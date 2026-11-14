import { fail, internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse } from "@/lib/api/map-db-error";
import { readJsonBody } from "@/lib/api/read-json-body";
import { requireRole } from "@/lib/auth/require-role";
import { ACCESS, hasAnyRole } from "@/lib/auth/role-menu";
import { isSameInstant, loadParticipantDetail } from "@/lib/participants/load-participant-detail";
import {
  NO_OPEN_BUSINESS_DAY_MESSAGE,
  PARTICIPANT_NOT_FOUND_MESSAGE,
  STALE_MESSAGE,
} from "@/lib/participants/participant-record";
import { participantFieldIssues } from "@/lib/participants/participant-rules";
import { participantIdSchema, updateParticipantSchema } from "@/lib/validation/participant-schemas";

/**
 * F002 A2 · GET /api/participants/{id} — ROLE-003/004/005/009.
 * One profile with effective status and D. DEC-001: `contact` only for ROLE-005 / ROLE-009;
 * for the others it is not even read, and the key is absent from the response.
 */
export async function GET(_request: Request, context: RouteContext<"/api/participants/[id]">) {
  const guard = await requireRole(ACCESS.participantsRead);
  if (!guard.ok) return guard.response;
  const id = participantIdSchema.safeParse((await context.params).id);
  if (!id.success) return notFound();

  try {
    const { session } = guard;
    const includeContact = hasAnyRole(session.roles, ACCESS.participantContact);
    const result = await loadParticipantDetail(session.supabase, id.data, includeContact);
    if (!result.ok) return dbErrorResponse("participants/detail", result.error);
    if (!result.participant) return notFound();
    return ok(result.participant);
  } catch (err) {
    return internalError("participants/detail", err);
  }
}

/**
 * F002 A4 · PATCH /api/participants/{id} — ROLE-005 only. Body: name, basis_no, valid_from,
 * valid_to, contact (the full editable set), reason, expected_updated_at.
 *   FR-403  optimistic lock: expected_updated_at must match, checked again by the UPDATE
 *           itself (`where updated_at = expected`), so a concurrent save → 409 STALE.
 *   BR-002  required fields by the stored type, valid_to after valid_from → 422.
 *   BR-007  reason is required → 422; stored in last_reason.
 *   BR-009  an effective 失効 profile cannot change valid_to (→ 422, use reinstate); moving
 *           valid_to to D or earlier on a live profile sets status 失効 at once.
 */
export async function PATCH(request: Request, context: RouteContext<"/api/participants/[id]">) {
  const guard = await requireRole(ACCESS.participantsWrite);
  if (!guard.ok) return guard.response;
  const id = participantIdSchema.safeParse((await context.params).id);
  if (!id.success) return notFound();
  const body = await readJsonBody(request, updateParticipantSchema);
  if (!body.ok) return body.response;

  const input = body.data;
  try {
    const { supabase } = guard.session;
    const current = await loadParticipantDetail(supabase, id.data, false);
    if (!current.ok) return dbErrorResponse("participants/update lookup", current.error);
    const row = current.participant;
    if (!row) return notFound();
    if (!isSameInstant(row.updated_at, input.expected_updated_at)) return fail(409, "STALE", STALE_MESSAGE);
    if (!row.reference_date || !row.effective_status) {
      return fail(409, "NO_OPEN_BUSINESS_DAY", NO_OPEN_BUSINESS_DAY_MESSAGE);
    }

    const issue = participantFieldIssues(row.type, input)[0];
    if (issue) return fail(422, "VALIDATION_FAILED", issue.message);
    const isExpired = row.effective_status === "失効";
    if (isExpired && input.valid_to !== row.valid_to) {
      return fail(422, "EXPIRED_USE_REINSTATE", "Hồ sơ đã hết hiệu lực, hãy dùng Cấp lại");
    }
    const expiresNow = !isExpired && input.valid_to !== null && input.valid_to <= row.reference_date;

    const { data, error } = await supabase
      .from("participants")
      .update({
        name: input.name,
        basis_no: input.basis_no,
        valid_from: input.valid_from,
        valid_to: input.valid_to,
        ...(input.contact !== undefined ? { contact: input.contact } : {}),
        last_reason: input.reason,
        ...(expiresNow ? { status: "失効" } : {}),
      })
      .eq("id", id.data)
      .eq("updated_at", input.expected_updated_at)
      .select("id")
      .maybeSingle();
    if (error) return dbErrorResponse("participants/update", error);
    if (!data) return fail(409, "STALE", STALE_MESSAGE);

    const updated = await loadParticipantDetail(supabase, id.data, true);
    if (!updated.ok) return dbErrorResponse("participants/update reload", updated.error);
    if (!updated.participant) return notFound();
    return ok(updated.participant);
  } catch (err) {
    return internalError("participants/update", err);
  }
}

function notFound() {
  return fail(404, "NOT_FOUND", PARTICIPANT_NOT_FOUND_MESSAGE);
}
