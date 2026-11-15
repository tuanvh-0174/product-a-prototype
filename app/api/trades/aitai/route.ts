import { handleCloseTrade } from "@/lib/trades/close-trade-route";

/**
 * F004 A2 · POST /api/trades/aitai — ROLE-003 only (FR-601; close_trade re-checks it, 42501 → 403).
 * Body: business_date, lot_id, buyer_id, qty, unit_price. result_time = server now().
 *   BR-003 day 締め済み → 409 DAY_LOCKED (checked first, inside the RPC); no such day → 422 NO_BUSINESS_DAY
 *   BR-002 lot not 下見済 / of another day → 422 LOT_NOT_TRADABLE; qty > available → 422 QTY_EXCEEDS_AVAILABLE
 *   BR-001 buyer not 有効 / not a buyer type on that day → 422 BUYER_NOT_ELIGIBLE (DEC-002 detail)
 *   BR-004 trade + lot decrement (0 → 確定) + 待機中 delivery in one transaction.
 * 201 { trade, available_qty, lot_status, delivery_id }.
 */
export async function POST(request: Request) {
  return handleCloseTrade(request, "相対");
}
