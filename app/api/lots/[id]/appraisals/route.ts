import { fail, internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse, mapDbError } from "@/lib/api/map-db-error";
import { readJsonBody } from "@/lib/api/read-json-body";
import { requireRole } from "@/lib/auth/require-role";
import { LOT_ACCESS } from "@/lib/lots/lot-access";
import type { AppraisalCreated } from "@/lib/lots/lot-record";
import { appraisalSchema, lotIdSchema } from "@/lib/validation/lot-schemas";

const LOT_NOT_FOUND = { key: "lots.notFound" } as const;

/**
 * F003 A5 · POST /api/lots/{id}/appraisals — ROLE-002 only (FR-602; record_appraisal re-checks
 * it, 42501 → 403). Body: result_code, note, based_on_appraisal_id (the newest appraisal id
 * the screen showed, null when there was none). One transaction in the RPC:
 *   BR-006 result_code must be a 記録候補, note <= 500 → 422
 *   F006 BR-001 the lot's business day is 締め済み → 409 DAY_LOCKED (migration 0019)
 *   BR-005 / B23 a 確定 lot → 409 LOT_FINALIZED
 *   BR-008 the lot row is locked; based_on ≠ the newest appraisal → 409 STALE_LOT (the screen
 *          then reloads the lot to show the current result)
 *   BR-007 appraised_by = auth.uid(); the first appraisal moves 受付 → 下見済.
 * 201 { id, appraised_at }. Unknown lot → 404.
 */
export async function POST(request: Request, context: RouteContext<"/api/lots/[id]/appraisals">) {
  const guard = await requireRole(LOT_ACCESS.appraise);
  if (!guard.ok) return guard.response;
  const id = lotIdSchema.safeParse((await context.params).id);
  if (!id.success) return fail(404, "NOT_FOUND", LOT_NOT_FOUND);
  const body = await readJsonBody(request, appraisalSchema);
  if (!body.ok) return body.response;

  const input = body.data;
  try {
    const { data, error } = await guard.session.supabase
      .rpc("record_appraisal", {
        p_lot_id: id.data,
        p_result_code: input.result_code,
        p_note: input.note,
        p_based_on_appraisal_id: input.based_on_appraisal_id,
      })
      .single();
    if (error) {
      if (mapDbError(error)?.code === "NOT_FOUND") return fail(404, "NOT_FOUND", LOT_NOT_FOUND);
      return dbErrorResponse("lots/appraise", error);
    }
    return ok(data as AppraisalCreated, 201);
  } catch (err) {
    return internalError("lots/appraise", err);
  }
}
