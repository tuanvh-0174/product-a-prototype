import { z } from "zod";
import { msg } from "@/lib/i18n/zod-issue-message";
import { DELIVERY_STATUS_FILTER_KEYS } from "@/lib/deliveries/delivery-record";
import { countDecimals } from "@/lib/validation/lot-schemas";

/**
 * F005 payloads, shared by the delivery screens and the /api/deliveries* routes. Messages are
 * catalog keys. record_delivery_piece (migration 0016) is the authority for the quantity rules:
 * qty > 0 with the unit's precision (422 INVALID_QTY, BR-004) and qty <= remaining (422
 * OVER_REMAINING, BR-001); the route schema only rejects a body that is not a number.
 */

const QTY_MAX = 99_999_999_999;
const filterMessage = msg("deliveries.errors.filterInvalid");

/** A1 · GET /api/deliveries?status=&date= (date absent = current business date). */
export const deliveryListQuerySchema = z.object({
  status: z.enum(DELIVERY_STATUS_FILTER_KEYS, { error: filterMessage }).optional(),
  date: z.iso.date({ error: filterMessage }).optional(),
});

/** A4 · POST /api/deliveries/{id}/records body. recorded_by / recorded_at are never accepted. */
export const deliveryPieceSchema = z.object({
  qty: z.number({ error: msg("deliveries.errors.qtyRequired") }).max(QTY_MAX, msg("deliveries.errors.qtyTooLarge")),
});

/** Path `{id}` of the delivery routes: a malformed id can only be "not found". */
export const deliveryIdSchema = z.uuid().transform((value) => value.toLowerCase());

/**
 * Client-side check of one piece before sending (the RPC decides again): message key, or null.
 * `remaining` and `decimalPlaces` come from the detail the screen shows; `remainingText` is
 * `remaining` formatted with its unit for the message.
 */
export function deliveryPieceMessage(qty: number | undefined, decimalPlaces: number, remaining: number, remainingText: string): string | null {
  if (qty === undefined) return msg("deliveries.errors.qtyRequired");
  if (!Number.isFinite(qty) || qty <= 0 || countDecimals(qty) > decimalPlaces) return msg("deliveries.errors.qtyInvalid");
  if (qty > remaining) return msg("deliveries.errors.overRemaining", { n: remainingText });
  return null;
}
