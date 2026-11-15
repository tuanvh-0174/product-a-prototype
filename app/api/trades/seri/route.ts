import { handleCloseTrade } from "@/lib/trades/close-trade-route";

/**
 * F004 A3 · POST /api/trades/seri — ROLE-003 only (FR-601; close_trade re-checks it).
 * Body: business_date, lot_id, buyer_id (the winning bidder), qty, unit_price, result_time.
 * Same rules and answers as A2 (one RPC, ALG-001), plus BR-005: result_time not after now and on
 * the JST date of the business day, else 422 VALIDATION_FAILED (zod here, close_trade again).
 */
export async function POST(request: Request) {
  return handleCloseTrade(request, "せり");
}
