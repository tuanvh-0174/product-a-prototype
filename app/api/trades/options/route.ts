import { internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse } from "@/lib/api/map-db-error";
import { readQueryParams } from "@/lib/api/read-query-params";
import { requireRole } from "@/lib/auth/require-role";
import { TRADE_ACCESS } from "@/lib/trades/trade-access";
import { loadTradeOptions } from "@/lib/trades/trade-queries";
import { tradeOptionsQuerySchema } from "@/lib/validation/trade-schemas";

/**
 * F004 A1 · GET /api/trades/options?business_date= — ROLE-003 only (data for the write forms).
 * Default date = the current business date (latest 未締め, B1). Returns the day's status (so the
 * form can disable 確定 on a locked day), its 下見済 lots with available_qty > 0 (DEC-003) and the
 * buyers eligible that day (eligible_buyers, BR-001). Read-only.
 */
export async function GET(request: Request) {
  const guard = await requireRole(TRADE_ACCESS.write);
  if (!guard.ok) return guard.response;
  const query = await readQueryParams(request, tradeOptionsQuerySchema);
  if (!query.ok) return query.response;

  try {
    const result = await loadTradeOptions(guard.session.supabase, query.data.business_date);
    if (!result.ok) return dbErrorResponse("trades/options", result.error);
    return ok(result.value);
  } catch (err) {
    return internalError("trades/options", err);
  }
}
