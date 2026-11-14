import { fail, internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse } from "@/lib/api/map-db-error";
import { readJsonBody } from "@/lib/api/read-json-body";
import { requireRole } from "@/lib/auth/require-role";
import { ACCESS } from "@/lib/auth/role-menu";
import { isSameInstant, loadParticipantDetail } from "@/lib/participants/load-participant-detail";
import { getT } from "@/lib/i18n/server";
import { decodeMessage } from "@/lib/i18n/zod-issue-message";
import { ACTION_TARGET, ACTIONS_BY_STATUS, VALID_RANGE_MESSAGE } from "@/lib/participants/participant-rules";
import { participantIdSchema, participantStatusSchema } from "@/lib/validation/participant-schemas";

const PARTICIPANT_NOT_FOUND = { key: "apiDetails.participantNotFound" } as const;

/**
 * F002 A5 · POST /api/participants/{id}/status — ROLE-005 only.
 * Body { action: suspend | resume | expire | reinstate, reason, valid_to?, expected_updated_at }.
 * The transition is looked up from the EFFECTIVE status (SM-001), so a profile whose
 * valid_to has passed is 失効 and only `reinstate` applies; anything else → 422
 * TRANSITION_NOT_ALLOWED (FR-401). BR-007: reason required. B14: reinstate needs a new
 * valid_to after D (and after valid_from) and sets status 有効. FR-403 lock as in A4.
 */
export async function POST(request: Request, context: RouteContext<"/api/participants/[id]/status">) {
  const guard = await requireRole(ACCESS.participantsWrite);
  if (!guard.ok) return guard.response;
  const id = participantIdSchema.safeParse((await context.params).id);
  if (!id.success) return fail(404, "NOT_FOUND", PARTICIPANT_NOT_FOUND);
  const body = await readJsonBody(request, participantStatusSchema);
  if (!body.ok) return body.response;

  const input = body.data;
  try {
    const { supabase } = guard.session;
    const current = await loadParticipantDetail(supabase, id.data, false);
    if (!current.ok) return dbErrorResponse("participants/status lookup", current.error);
    const row = current.participant;
    if (!row) return fail(404, "NOT_FOUND", PARTICIPANT_NOT_FOUND);
    if (!isSameInstant(row.updated_at, input.expected_updated_at)) return fail(409, "STALE");
    const from = row.effective_status;
    if (!row.reference_date || !from) return fail(409, "NO_OPEN_BUSINESS_DAY");

    const to = ACTION_TARGET[input.action];
    if (!ACTIONS_BY_STATUS[from].includes(input.action)) {
      const t = await getT();
      const statusFrom = t(`enums.participantStatus.${from}`);
      return fail(
        422,
        "TRANSITION_NOT_ALLOWED",
        from === to
          ? {
              key: "apiDetails.transitionSame",
              params: { status: statusFrom, action: t(`participants.actions.${input.action}`).toLowerCase() },
            }
          : { key: "apiDetails.transitionFrom", params: { from: statusFrom, to: t(`enums.participantStatus.${to}`) } },
      );
    }

    const changes: { status: string; last_reason: string; valid_to?: string } = {
      status: to,
      last_reason: input.reason,
    };
    if (input.action === "reinstate") {
      if (!input.valid_to || input.valid_to <= row.reference_date) {
        return fail(422, "VALIDATION_FAILED", { key: "validation.newValidToAfterReference" });
      }
      if (input.valid_to <= row.valid_from) return fail(422, "VALIDATION_FAILED", decodeMessage(VALID_RANGE_MESSAGE));
      changes.valid_to = input.valid_to;
    }

    const { data, error } = await supabase
      .from("participants")
      .update(changes)
      .eq("id", id.data)
      .eq("updated_at", input.expected_updated_at)
      .select("id")
      .maybeSingle();
    if (error) return dbErrorResponse("participants/status", error);
    if (!data) return fail(409, "STALE");

    const updated = await loadParticipantDetail(supabase, id.data, true);
    if (!updated.ok) return dbErrorResponse("participants/status reload", updated.error);
    if (!updated.participant) return fail(404, "NOT_FOUND", PARTICIPANT_NOT_FOUND);
    return ok(updated.participant);
  } catch (err) {
    return internalError("participants/status", err);
  }
}
