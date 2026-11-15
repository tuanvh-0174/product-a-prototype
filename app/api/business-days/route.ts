import { internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse } from "@/lib/api/map-db-error";
import { requireRole } from "@/lib/auth/require-role";
import { RECONCILIATION_ACCESS } from "@/lib/reconciliation/reconciliation-access";
import { listBusinessDays } from "@/lib/reconciliation/reconciliation-queries";

/**
 * F006 A4 · GET /api/business-days — ROLE-005, ROLE-008, ROLE-009 (read-only). The newest 90 days
 * (BUSINESS_DAY_LIST_MAX_ROWS), newest first, in one RPC (list_business_days, 0020):
 * { date, status, lockedBy, lockedAt, reconciliation: { version, diffCount, checkedBy } | null,
 * blockers }. blockers (BR-003) come from reconciliation_blockers for 未締め days; they are a hint —
 * lock_business_day decides again under its row lock.
 */
export async function GET() {
  const guard = await requireRole(RECONCILIATION_ACCESS.read);
  if (!guard.ok) return guard.response;

  try {
    const result = await listBusinessDays(guard.session.supabase);
    if (!result.ok) return dbErrorResponse("business-days/list", result.error);
    return ok(result.value);
  } catch (err) {
    return internalError("business-days/list", err);
  }
}
