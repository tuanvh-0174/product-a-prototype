import { fail, internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse } from "@/lib/api/map-db-error";
import { readJsonBody } from "@/lib/api/read-json-body";
import { requireRole } from "@/lib/auth/require-role";
import { ACCESS } from "@/lib/auth/role-menu";
import { isSameInstant, loadParticipantDetail } from "@/lib/participants/load-participant-detail";
import {
  NO_OPEN_BUSINESS_DAY_MESSAGE,
  PARTICIPANT_NOT_FOUND_MESSAGE,
  STALE_MESSAGE,
} from "@/lib/participants/participant-record";
import {
  ACTION_LABELS,
  ACTION_TARGET,
  ACTIONS_BY_STATUS,
  VALID_RANGE_MESSAGE,
} from "@/lib/participants/participant-rules";
import { participantIdSchema, participantStatusSchema } from "@/lib/validation/participant-schemas";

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
  if (!id.success) return fail(404, "NOT_FOUND", PARTICIPANT_NOT_FOUND_MESSAGE);
  const body = await readJsonBody(request, participantStatusSchema);
  if (!body.ok) return body.response;

  const input = body.data;
  try {
    const { supabase } = guard.session;
    const current = await loadParticipantDetail(supabase, id.data, false);
    if (!current.ok) return dbErrorResponse("participants/status lookup", current.error);
    const row = current.participant;
    if (!row) return fail(404, "NOT_FOUND", PARTICIPANT_NOT_FOUND_MESSAGE);
    if (!isSameInstant(row.updated_at, input.expected_updated_at)) return fail(409, "STALE", STALE_MESSAGE);
    const from = row.effective_status;
    if (!row.reference_date || !from) return fail(409, "NO_OPEN_BUSINESS_DAY", NO_OPEN_BUSINESS_DAY_MESSAGE);

    const to = ACTION_TARGET[input.action];
    if (!ACTIONS_BY_STATUS[from].includes(input.action)) {
      const message =
        from === to
          ? `Hồ sơ đang ở trạng thái ${from}, không thể ${ACTION_LABELS[input.action].toLowerCase()}`
          : `Không thể chuyển từ ${from} sang ${to}`;
      return fail(422, "TRANSITION_NOT_ALLOWED", message);
    }

    const changes: { status: string; last_reason: string; valid_to?: string } = {
      status: to,
      last_reason: input.reason,
    };
    if (input.action === "reinstate") {
      if (!input.valid_to || input.valid_to <= row.reference_date) {
        return fail(422, "VALIDATION_FAILED", "Nhập ngày hết hiệu lực mới sau ngày nghiệp vụ hiện tại");
      }
      if (input.valid_to <= row.valid_from) return fail(422, "VALIDATION_FAILED", VALID_RANGE_MESSAGE);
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
    if (!data) return fail(409, "STALE", STALE_MESSAGE);

    const updated = await loadParticipantDetail(supabase, id.data, true);
    if (!updated.ok) return dbErrorResponse("participants/status reload", updated.error);
    if (!updated.participant) return fail(404, "NOT_FOUND", PARTICIPANT_NOT_FOUND_MESSAGE);
    return ok(updated.participant);
  } catch (err) {
    return internalError("participants/status", err);
  }
}
