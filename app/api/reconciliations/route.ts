import { fail, internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse } from "@/lib/api/map-db-error";
import { readQueryParams } from "@/lib/api/read-query-params";
import { requireRole } from "@/lib/auth/require-role";
import { RECONCILIATION_ACCESS } from "@/lib/reconciliation/reconciliation-access";
import { loadReconciliationView } from "@/lib/reconciliation/reconciliation-queries";
import { buildReconciliation } from "@/lib/reconciliation/reconciliation-write-service";
import { reconciliationQuerySchema } from "@/lib/validation/reconciliation-schemas";

/**
 * F006 A1 · GET /api/reconciliations?date= — ROLE-005, ROLE-008, ROLE-009 (008 / 009 read-only).
 * date defaults to the current business date (B1). Returns { day, reconciliation | null, stale,
 * canWrite }: the latest version of the day, the BR-002 stale flag from reconciliation_blockers
 * (false on a 締め済み day) and DEC-001 canWrite. Malformed date -> 422; no such day -> 422
 * NO_BUSINESS_DAY.
 */
export async function GET(request: Request) {
  const guard = await requireRole(RECONCILIATION_ACCESS.read);
  if (!guard.ok) return guard.response;
  const query = await readQueryParams(request, reconciliationQuerySchema);
  if (!query.ok) return query.response;

  try {
    const result = await loadReconciliationView(guard.session.supabase, query.data.date, guard.session.roles);
    if (!result.ok) return dbErrorResponse("reconciliations/read", result.error);
    if (!result.value) return fail(422, "NO_BUSINESS_DAY");
    return ok(result.value);
  } catch (err) {
    return internalError("reconciliations/read", err);
  }
}

/**
 * F006 A2 · POST /api/reconciliations { date } — ROLE-005 only. build_reconciliation stores a new
 * 暫定 version (max + 1) from reconciliation_lines. 201; 締め済み -> 409 DAY_LOCKED; no such day -> 422.
 */
export async function POST(request: Request) {
  return buildReconciliation(request);
}
