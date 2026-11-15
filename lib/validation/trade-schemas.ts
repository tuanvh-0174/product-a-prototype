import { z } from "zod";
import { msg } from "@/lib/i18n/zod-issue-message";
import { TRADE_KINDS } from "@/lib/trades/trade-record";
import { countDecimals } from "@/lib/validation/lot-schemas";

/**
 * F004 payloads, shared by the trade screens and the /api/trades* routes. Messages are catalog
 * keys. The unit-specific precision (case = whole numbers) and every business rule are checked
 * again by close_trade (migration 0015), which is the authority; these schemas only stop
 * malformed input early (422 VALIDATION_FAILED) and give the form its per-field messages.
 */

/** trades.qty is numeric(12,1): at most 11 integer digits, at most one decimal (kg). */
const QTY_MAX = 99_999_999_999;
/** trades.unit_price is a Postgres integer. */
const PRICE_MAX = 2_147_483_647;
/** §4.6 BUSINESS_TZ (BR-005). */
const BUSINESS_TZ = "Asia/Tokyo";
/** ISO-8601 instant with an explicit offset ("2026-11-14T04:12:00+09:00", "…Z"). */
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,6})?)?(Z|[+-]\d{2}:\d{2})$/;

const JST_DATE = new Intl.DateTimeFormat("en-CA", { timeZone: BUSINESS_TZ, year: "numeric", month: "2-digit", day: "2-digit" });

/** "YYYY-MM-DD" of an instant on the JST calendar (BR-005). */
export function jstDateOf(value: Date): string {
  return JST_DATE.format(value);
}

/**
 * BR-005 (せり): message key when result_time is not an instant, is after `now`, or is not on
 * the JST calendar date of the business day; null when it is valid.
 */
export function resultTimeMessage(resultTime: string, businessDate: string, now: Date = new Date()): string | null {
  const at = new Date(resultTime);
  if (!INSTANT.test(resultTime) || Number.isNaN(at.getTime())) return msg("trades.errors.resultTimeRequired");
  if (at.getTime() > now.getTime()) return msg("trades.errors.resultTimeFuture");
  if (jstDateOf(at) !== businessDate) return msg("trades.errors.resultTimeOtherDay");
  return null;
}

const qtyRequired = msg("trades.errors.qtyRequired");
const priceInvalid = msg("trades.errors.priceInvalid");

const tradeShape = {
  business_date: z.iso.date({ error: msg("trades.errors.businessDateRequired") }),
  lot_id: z.uuid({ error: msg("trades.errors.lotRequired") }),
  buyer_id: z.uuid({ error: msg("trades.errors.buyerRequired") }),
  qty: z
    .number({ error: qtyRequired })
    .positive(msg("trades.errors.qtyPositive"))
    .max(QTY_MAX, msg("trades.errors.qtyTooLarge"))
    .refine((value) => countDecimals(value) <= 1, msg("trades.errors.qtyFormat")),
  unit_price: z.number({ error: priceInvalid }).int(priceInvalid).positive(priceInvalid).max(PRICE_MAX, priceInvalid),
};

/**
 * A2 · POST /api/trades/aitai body. kind, result_time (server now()), trade_code, status and
 * closed_by are never accepted: close_trade sets them (unknown keys are dropped).
 */
export const aitaiTradeSchema = z.object(tradeShape);

/** A3 · POST /api/trades/seri body: the winning bidder plus result_time (BR-005). */
export const seriTradeSchema = z
  .object({
    ...tradeShape,
    buyer_id: z.uuid({ error: msg("trades.errors.winnerRequired") }),
    result_time: z.string({ error: msg("trades.errors.resultTimeRequired") }),
  })
  .superRefine((value, ctx) => {
    const message = resultTimeMessage(value.result_time, value.business_date);
    if (message) ctx.addIssue({ code: "custom", path: ["result_time"], message });
  });

export type AitaiTradeInput = z.infer<typeof aitaiTradeSchema>;
export type SeriTradeInput = z.infer<typeof seriTradeSchema>;

const filterMessage = msg("trades.errors.filterInvalid");

/** A1 · GET /api/trades/options?business_date= (absent = current business date). */
export const tradeOptionsQuerySchema = z.object({
  business_date: z.iso.date({ error: filterMessage }).optional(),
});

/** A4 · GET /api/trades?business_date=&lot_id=&buyer_id=&kind=&page= (AND-combined). */
export const tradeListQuerySchema = z.object({
  business_date: z.iso.date({ error: filterMessage }).optional(),
  lot_id: z.uuid({ error: filterMessage }).optional(),
  buyer_id: z.uuid({ error: filterMessage }).optional(),
  kind: z.enum(TRADE_KINDS, { error: filterMessage }).optional(),
  page: z.coerce.number({ error: filterMessage }).int(filterMessage).min(1, filterMessage).max(100_000, filterMessage).optional(),
});
