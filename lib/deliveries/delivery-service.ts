import "server-only";

import { formatQtyWithUnit } from "@/components/lots/lot-format";
import { fail, internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse, mapDbError } from "@/lib/api/map-db-error";
import { readJsonBody } from "@/lib/api/read-json-body";
import type { SessionSupabase } from "@/lib/auth/get-session-roles";
import { requireRole } from "@/lib/auth/require-role";
import { getLocale, getT } from "@/lib/i18n/server";
import type { MessageRef } from "@/lib/i18n/zod-issue-message";
import { deliveryIdSchema, deliveryPieceSchema } from "@/lib/validation/delivery-schemas";
import { DELIVERY_ACCESS } from "./delivery-access";
import type { DeliveryStatus, DeliveryWriteResult } from "./delivery-record";

export type DeliveryWrite = "start" | "record" | "complete";

const NOT_FOUND: MessageRef = { key: "deliveries.notFound" };

type RpcRow = { id: string; status: DeliveryStatus; delivered_qty: number | string };

/**
 * Shared body of the three F005 write routes (A3 start, A4 record a piece, A5 confirm completion).
 * Order: requireRole([ROLE-004]) before anything else → path id (malformed = 404) → body (A4 only,
 * zod: a number) → the RPC, which re-checks the role and owns every rule in one transaction:
 * day lock of the trade's date (409 DAY_LOCKED, B12), state (409 INVALID_STATE), precision (422
 * INVALID_QTY) and cap (422 OVER_REMAINING, with the remaining quantity in the message). The
 * route never pre-checks the day or the remaining quantity (B9).
 *   start    → start_delivery(id)
 *   record   → record_delivery_piece(id, qty)
 *   complete → record_delivery_piece(id, null): the RPC records exactly the remaining quantity.
 * 200 { id, status, delivered_qty } of the delivery after the write. Unknown id → 404.
 */
export async function runDeliveryWrite(request: Request, rawId: string, action: DeliveryWrite) {
  const guard = await requireRole(DELIVERY_ACCESS.write);
  if (!guard.ok) return guard.response;
  const id = deliveryIdSchema.safeParse(rawId);
  if (!id.success) return fail(404, "NOT_FOUND", NOT_FOUND);

  let qty: number | null = null;
  if (action === "record") {
    const body = await readJsonBody(request, deliveryPieceSchema);
    if (!body.ok) return body.response;
    qty = body.data.qty;
  }

  const { supabase } = guard.session;
  try {
    const call =
      action === "start"
        ? supabase.rpc("start_delivery", { p_delivery_id: id.data })
        : supabase.rpc("record_delivery_piece", { p_delivery_id: id.data, p_qty: qty });
    const { data, error } = await call.single();
    if (error) return deliveryWriteError(supabase, error, id.data);

    const row = data as RpcRow;
    return ok<DeliveryWriteResult>({ id: row.id, status: row.status, delivered_qty: Number(row.delivered_qty) });
  } catch (err) {
    return internalError(`deliveries/${action}`, err);
  }
}

async function deliveryWriteError(supabase: SessionSupabase, error: unknown, id: string) {
  const mapped = mapDbError(error);
  if (mapped?.code === "NOT_FOUND") return fail(404, "NOT_FOUND", NOT_FOUND);
  if (mapped?.code === "OVER_REMAINING") {
    const detail = await remainingDetail(supabase, id);
    if (detail) return fail(mapped.status, mapped.code, detail);
  }
  return dbErrorResponse("deliveries/write", error);
}

/** BR-001 context: what is left to deliver now, with its unit (read after the refusal). */
async function remainingDetail(supabase: SessionSupabase, id: string): Promise<MessageRef | null> {
  const { data, error } = await supabase
    .from("deliveries")
    .select("delivered_qty, trade:trades(qty, lot:lots(unit, unit_info:units(decimal_places)))")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) return null;
  const row = data as unknown as {
    delivered_qty: number | string;
    trade: { qty: number | string; lot: { unit: string; unit_info: { decimal_places: number } | null } | null } | null;
  };
  if (!row.trade?.lot) return null;
  const remaining = Math.round((Number(row.trade.qty) - Number(row.delivered_qty)) * 10) / 10;
  const [t, locale] = [await getT(), await getLocale()];
  const text = formatQtyWithUnit(t, locale, remaining, row.trade.lot.unit_info?.decimal_places ?? 0, row.trade.lot.unit);
  return { key: "apiDetails.overRemaining", params: { remaining: text } };
}
