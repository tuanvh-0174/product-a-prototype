import { internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse } from "@/lib/api/map-db-error";
import { readQueryParams } from "@/lib/api/read-query-params";
import { requireRole } from "@/lib/auth/require-role";
import { TRADE_ACCESS } from "@/lib/trades/trade-access";
import { listTrades } from "@/lib/trades/trade-queries";
import { tradeListQuerySchema } from "@/lib/validation/trade-schemas";

/**
 * F004 A4 · GET /api/trades?business_date=&lot_id=&buyer_id=&kind=&page= — ROLE-003, ROLE-005,
 * ROLE-009 (005 / 009 read-only, BR-006). Filters combine with AND; business_date defaults to the
 * current business date. Newest result first, LIST_PAGE_SIZE rows per page, amount = qty ×
 * unit_price; no cancel or adjust (FR-354). Read-only.
 */
export async function GET(request: Request) {
  const guard = await requireRole(TRADE_ACCESS.read);
  if (!guard.ok) return guard.response;
  const query = await readQueryParams(request, tradeListQuerySchema);
  if (!query.ok) return query.response;

  try {
    const result = await listTrades(guard.session.supabase, query.data);
    if (!result.ok) return dbErrorResponse("trades/list", result.error);
    return ok(result.value);
  } catch (err) {
    return internalError("trades/list", err);
  }
}
