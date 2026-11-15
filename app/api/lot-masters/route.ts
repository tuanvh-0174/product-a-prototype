import { internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse } from "@/lib/api/map-db-error";
import { requireRole } from "@/lib/auth/require-role";
import { loadLotMasters } from "@/lib/lots/load-lot-masters";
import { LOT_ACCESS } from "@/lib/lots/lot-access";

/**
 * F003 A1 · GET /api/lot-masters — ROLE-001..005, ROLE-009 (read-only, FR-001).
 * Items, package types, units, 記録候補, the 有効 wholesalers on D, and D itself (the
 * current business date, null when no day is open). Read under the caller's RLS; no writes.
 */
export async function GET() {
  const guard = await requireRole(LOT_ACCESS.read);
  if (!guard.ok) return guard.response;

  try {
    const result = await loadLotMasters(guard.session.supabase);
    if (!result.ok) return dbErrorResponse("lot-masters", result.error);
    return ok(result.value);
  } catch (err) {
    return internalError("lot-masters", err);
  }
}
