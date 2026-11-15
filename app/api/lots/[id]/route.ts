import { fail, internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse } from "@/lib/api/map-db-error";
import { requireRole } from "@/lib/auth/require-role";
import { LOT_ACCESS } from "@/lib/lots/lot-access";
import { loadLotDetail } from "@/lib/lots/lot-queries";
import { lotIdSchema } from "@/lib/validation/lot-schemas";

/**
 * F003 A3 · GET /api/lots/{id} — ROLE-001..005, ROLE-009 (read-only).
 * The lot with its masters, quantities (BR-004), status (SM-001) and the whole appraisal
 * history, newest first ([0] = current result, FR-222). Unknown or malformed id → 404.
 */
export async function GET(_request: Request, context: RouteContext<"/api/lots/[id]">) {
  const guard = await requireRole(LOT_ACCESS.read);
  if (!guard.ok) return guard.response;
  const id = lotIdSchema.safeParse((await context.params).id);
  if (!id.success) return fail(404, "NOT_FOUND", { key: "lots.notFound" });

  try {
    const result = await loadLotDetail(guard.session.supabase, id.data);
    if (!result.ok) return dbErrorResponse("lots/detail", result.error);
    if (!result.value) return fail(404, "NOT_FOUND", { key: "lots.notFound" });
    return ok(result.value);
  } catch (err) {
    return internalError("lots/detail", err);
  }
}
