import { parseQty } from "@/components/lots/lot-intake-values";
import type { ErrorRef } from "@/lib/api/use-error-text";
import { decodeMessage, issueMessage, msg } from "@/lib/i18n/zod-issue-message";
import type { TradeKind, TradeLotOption } from "@/lib/trades/trade-record";
import { qtyPrecisionMessage } from "@/lib/validation/lot-schemas";
import { aitaiTradeSchema, seriTradeSchema } from "@/lib/validation/trade-schemas";

/** Raw form state of SCR-aitai-trade-entry / SCR-seri-result-entry (every input is a string). */
export type TradeFormValues = {
  lot_id: string;
  buyer_id: string;
  qty: string;
  unit_price: string;
  /** せり only: "HH:mm" in JST on the business date (E08). */
  result_time: string;
};
export type TradeFormField = keyof TradeFormValues;
export type TradeFormErrors = Partial<Record<TradeFormField | "business_date", ErrorRef>>;

/** Screen order, for "focus the first invalid field". */
export const TRADE_FIELDS: readonly TradeFormField[] = ["lot_id", "buyer_id", "qty", "unit_price", "result_time"];

const JST_CLOCK = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tokyo", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** Current JST wall clock "HH:mm" (E08 default: now). */
export function jstClockNow(): string {
  return JST_CLOCK.format(new Date());
}

export function emptyTradeValues(): TradeFormValues {
  return { lot_id: "", buyer_id: "", qty: "", unit_price: "", result_time: jstClockNow() };
}

/** "2026-11-14" + "04:12" → "2026-11-14T04:12:00+09:00" (the market's offset); "" when incomplete. */
export function toResultTime(businessDate: string, clock: string): string {
  return businessDate && /^\d{2}:\d{2}$/.test(clock) ? `${businessDate}T${clock}:00+09:00` : "";
}

/** Body of POST /api/trades/aitai or /seri. */
export function toTradePayload(kind: TradeKind, businessDate: string, values: TradeFormValues) {
  const base = {
    business_date: businessDate,
    lot_id: values.lot_id,
    buyer_id: values.buyer_id,
    qty: parseQty(values.qty),
    unit_price: parseQty(values.unit_price),
  };
  return kind === "せり" ? { ...base, result_time: toResultTime(businessDate, values.result_time) } : base;
}

/**
 * Client-side run of the server's schema (same zod schema), plus what only the screen knows:
 * the selected lot's unit precision and available quantity. Errors are refs, translated at render.
 * The server (close_trade) decides again; this only saves a round trip.
 */
export function validateTrade(
  kind: TradeKind,
  businessDate: string,
  values: TradeFormValues,
  lot: TradeLotOption | undefined,
  availableText: string,
): TradeFormErrors {
  const errors: TradeFormErrors = {};
  const payload = toTradePayload(kind, businessDate, values);
  const parsed = (kind === "せり" ? seriTradeSchema : aitaiTradeSchema).safeParse(payload);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as TradeFormField | "business_date";
      errors[field] ??= issueMessage(issue);
    }
  }

  const qty = payload.qty;
  if (!errors.qty && lot && qty !== undefined && Number.isFinite(qty)) {
    const precision = qtyPrecisionMessage(qty, lot.unit_decimals);
    if (precision) errors.qty = decodeMessage(precision);
    else if (qty > lot.available_qty) errors.qty = decodeMessage(msg("trades.errors.qtyOverAvailable", { n: availableText }));
  }
  return errors;
}
