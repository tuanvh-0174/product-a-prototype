/**
 * F004 response shapes (snake_case, as in the technical spec), shared by the /api/trades*
 * routes and the trade screens. Trade kind and business-day status are fixed value sets shown
 * through the `enums` catalog; lot codes, item and buyer names are DB data shown as stored.
 */

/** trades.kind (stored values; never compared by their translated label). */
export const TRADE_KINDS = ["相対", "せり"] as const;
export type TradeKind = (typeof TRADE_KINDS)[number];

export type BusinessDayStatus = "未締め" | "締め済み";

/** qty × unit_price (FR-204), exact to the one decimal place a kg quantity can have (no float noise). */
export function tradeAmount(qty: number, unitPrice: number): number {
  return Math.round(qty * 10 * unitPrice) / 10;
}

/** §4.6 LIST_PAGE_SIZE: rows per page of the trade list (A4). */
export const LIST_PAGE_SIZE = 50;

/** A4 filter choices: at most this many lots and this many buyers (each bounded in the database). */
export const FILTER_CHOICES_MAX_ROWS = 200;

/** A1 · a 下見済 lot of the day with something left to sell (DEC-003). */
export type TradeLotOption = {
  id: string;
  lot_code: string;
  item_name: string | null;
  package_type_name: string | null;
  unit: string;
  unit_decimals: number;
  available_qty: number;
};

/** A1 · a participant that may buy on the day (eligible_buyers, BR-001). */
export type TradeBuyerOption = { id: string; code: string; name: string; type: string };

/** A1 · GET /api/trades/options. */
export type TradeOptions = {
  /** The requested date, or the current business date (latest 未締め, B1); null when none is open. */
  business_date: string | null;
  /** null = no business_days row for the date (writes answer NO_BUSINESS_DAY). */
  day_status: BusinessDayStatus | null;
  lots: TradeLotOption[];
  buyers: TradeBuyerOption[];
};

/** A2 / A3 · POST /api/trades/{aitai,seri} answer (201). */
export type TradeCreated = {
  trade: {
    id: string;
    trade_code: string;
    kind: TradeKind;
    business_date: string;
    lot_id: string;
    buyer_id: string;
    qty: number;
    unit_price: number;
    amount: number;
    result_time: string;
  };
  /** The lot's available quantity after this trade (FR-205); 0 = the lot became 確定. */
  available_qty: number;
  lot_status: string;
  delivery_id: string;
};

/** A4 · one row of GET /api/trades (amount = qty × unit_price, computed on read). */
export type TradeListItem = {
  id: string;
  trade_code: string;
  business_date: string;
  kind: TradeKind;
  qty: number;
  unit_price: number;
  amount: number;
  result_time: string;
  lot: { id: string; lot_code: string; item_name: string | null; unit: string; unit_decimals: number } | null;
  buyer: { id: string; code: string; name: string } | null;
};

/** A4 · GET /api/trades: one page, newest result first, plus the filter choices of the day. */
export type TradeListPage = {
  business_date: string | null;
  page: number;
  page_size: number;
  total: number;
  rows: TradeListItem[];
  /** Lots and buyers that have trades on business_date (E02 / E03 choices). */
  filters: { lots: { id: string; lot_code: string }[]; buyers: { id: string; code: string; name: string }[] };
};
