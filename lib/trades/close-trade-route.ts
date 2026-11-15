import "server-only";

import { fail, internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse, mapDbError } from "@/lib/api/map-db-error";
import { readJsonBody } from "@/lib/api/read-json-body";
import type { SessionSupabase } from "@/lib/auth/get-session-roles";
import { requireRole } from "@/lib/auth/require-role";
import { aitaiTradeSchema, seriTradeSchema, type AitaiTradeInput } from "@/lib/validation/trade-schemas";
import { availableQtyDetail, buyerDetail } from "./close-trade-error-detail";
import { TRADE_ACCESS } from "./trade-access";
import { tradeAmount, type TradeCreated, type TradeKind } from "./trade-record";

type CloseTradeRow = {
  id: string;
  trade_code: string;
  result_time: string;
  available_qty: number | string;
  lot_status: string;
  delivery_id: string;
};

/**
 * Shared body of A2 (POST /api/trades/aitai) and A3 (POST /api/trades/seri): one handler, one
 * RPC, no duplicated rule (ALG-001). Order: requireRole([ROLE-003]) before the body is read →
 * zod (422 VALIDATION_FAILED; BR-005 for せり) → close_trade, which re-checks the role and owns
 * every business rule inside one transaction (day lock 409, lot / buyer / qty 422). The route
 * never pre-checks the day or the stock (B9): a pre-check could only be stale.
 * 201 { trade, available_qty, lot_status, delivery_id } built from the input and the RPC row.
 */
export async function handleCloseTrade(request: Request, kind: TradeKind) {
  const guard = await requireRole(TRADE_ACCESS.write);
  if (!guard.ok) return guard.response;
  const body = await readJsonBody(request, kind === "せり" ? seriTradeSchema : aitaiTradeSchema);
  if (!body.ok) return body.response;

  const input = body.data;
  const resultTime = "result_time" in input ? input.result_time : null;
  const { supabase } = guard.session;
  try {
    const { data, error } = await supabase
      .rpc("close_trade", {
        p_kind: kind,
        p_business_date: input.business_date,
        p_lot_id: input.lot_id,
        p_buyer_id: input.buyer_id,
        p_qty: input.qty,
        p_unit_price: input.unit_price,
        p_result_time: resultTime,
      })
      .single();
    if (error) return closeTradeError(supabase, error, input);

    const row = data as CloseTradeRow;
    return ok<TradeCreated>(
      {
        trade: {
          id: row.id,
          trade_code: row.trade_code,
          kind,
          business_date: input.business_date,
          lot_id: input.lot_id,
          buyer_id: input.buyer_id,
          qty: input.qty,
          unit_price: input.unit_price,
          amount: tradeAmount(input.qty, input.unit_price),
          result_time: row.result_time,
        },
        available_qty: Number(row.available_qty),
        lot_status: row.lot_status,
        delivery_id: row.delivery_id,
      },
      201,
    );
  } catch (err) {
    return internalError("trades/close", err);
  }
}

/** Maps a close_trade error; two refusals carry their context (current stock, buyer status). */
async function closeTradeError(supabase: SessionSupabase, error: unknown, input: AitaiTradeInput) {
  const mapped = mapDbError(error);
  const detail =
    mapped?.code === "QTY_EXCEEDS_AVAILABLE"
      ? await availableQtyDetail(supabase, input.lot_id)
      : mapped?.code === "BUYER_NOT_ELIGIBLE"
        ? await buyerDetail(supabase, input.buyer_id, input.business_date)
        : null;
  if (mapped && detail) return fail(mapped.status, mapped.code, detail);
  return dbErrorResponse("trades/close", error);
}
