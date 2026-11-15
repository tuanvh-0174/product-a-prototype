import "server-only";

import type { SessionSupabase } from "@/lib/auth/get-session-roles";
import {
  FILTER_CHOICES_MAX_ROWS,
  LIST_PAGE_SIZE,
  tradeAmount,
  type BusinessDayStatus,
  type TradeBuyerOption,
  type TradeKind,
  type TradeListItem,
  type TradeListPage,
  type TradeOptions,
} from "./trade-record";

/**
 * F004 reads (A1 options, A4 list) under the caller's session, so RLS applies to every table.
 * Columns are always listed (P3 rule: no `*`, no whole-row embeds of participants / profiles).
 * Buyer eligibility is never recomputed here: it comes from eligible_buyers (migration 0015),
 * the same rule close_trade enforces. Database errors are returned, not thrown.
 */

type Lookup<T> = { ok: true; value: T } | { ok: false; error: unknown };

const LOT_OPTION_COLUMNS =
  "id, lot_code, unit, available_qty, item:items(name), package_type:package_types(name), unit_info:units(decimal_places)";
const TRADE_COLUMNS =
  "id, trade_code, business_date, kind, qty, unit_price, result_time, " +
  "lot:lots(id, lot_code, unit, item:items(name), unit_info:units(decimal_places)), buyer:participants(id, code, name)";

type RawLotOption = {
  id: string;
  lot_code: string;
  unit: string;
  available_qty: number | string;
  item: { name: string } | null;
  package_type: { name: string } | null;
  unit_info: { decimal_places: number } | null;
};
type RawTrade = {
  id: string;
  trade_code: string;
  business_date: string;
  kind: TradeKind;
  qty: number | string;
  unit_price: number;
  result_time: string;
  lot: { id: string; lot_code: string; unit: string; item: { name: string } | null; unit_info: { decimal_places: number } | null } | null;
  buyer: { id: string; code: string; name: string } | null;
};

/** The requested date, or the current business date (latest 未締め, B1; null when every day is locked). */
export async function resolveBusinessDate(supabase: SessionSupabase, requested?: string): Promise<Lookup<string | null>> {
  if (requested) return { ok: true, value: requested };
  const { data, error } = await supabase.rpc("current_business_date");
  if (error) return { ok: false, error };
  return { ok: true, value: typeof data === "string" ? data : null };
}

/** A1: the day's status, its 下見済 lots with stock left (DEC-003) and the buyers eligible that day. */
export async function loadTradeOptions(supabase: SessionSupabase, requested?: string): Promise<Lookup<TradeOptions>> {
  const day = await resolveBusinessDate(supabase, requested);
  if (!day.ok) return day;
  const date = day.value;
  if (!date) return { ok: true, value: { business_date: null, day_status: null, lots: [], buyers: [] } };

  const [status, lots, buyers] = await Promise.all([
    supabase.from("business_days").select("status").eq("date", date).maybeSingle(),
    supabase
      .from("lots")
      .select(LOT_OPTION_COLUMNS)
      .eq("business_date", date)
      .eq("status", "下見済")
      .gt("available_qty", 0)
      .order("lot_code"),
    supabase.rpc("eligible_buyers", { p_date: date }),
  ]);
  const failed = [status, lots, buyers].find((result) => result.error);
  if (failed?.error) return { ok: false, error: failed.error };

  return {
    ok: true,
    value: {
      business_date: date,
      day_status: ((status.data as { status: BusinessDayStatus } | null)?.status ?? null),
      lots: (lots.data as unknown as RawLotOption[]).map((row) => ({
        id: row.id,
        lot_code: row.lot_code,
        item_name: row.item?.name ?? null,
        package_type_name: row.package_type?.name ?? null,
        unit: row.unit,
        unit_decimals: row.unit_info?.decimal_places ?? 0,
        available_qty: Number(row.available_qty),
      })),
      buyers: buyers.data as unknown as TradeBuyerOption[],
    },
  };
}

export type TradeListFilters = { business_date?: string; lot_id?: string; buyer_id?: string; kind?: TradeKind; page?: number };

/** A4: one page of the day's trades, newest result first (FR-351..354), and the filter choices. */
export async function listTrades(supabase: SessionSupabase, filters: TradeListFilters): Promise<Lookup<TradeListPage>> {
  const day = await resolveBusinessDate(supabase, filters.business_date);
  if (!day.ok) return day;
  const date = day.value;
  const page = filters.page ?? 1;
  if (!date) return { ok: true, value: { business_date: null, page, page_size: LIST_PAGE_SIZE, total: 0, rows: [], filters: { lots: [], buyers: [] } } };

  const from = (page - 1) * LIST_PAGE_SIZE;
  let builder = supabase
    .from("trades")
    .select(TRADE_COLUMNS, { count: "exact" })
    .eq("business_date", date)
    .order("result_time", { ascending: false })
    .order("trade_code", { ascending: false })
    .range(from, from + LIST_PAGE_SIZE - 1);
  if (filters.lot_id) builder = builder.eq("lot_id", filters.lot_id);
  if (filters.buyer_id) builder = builder.eq("buyer_participant_id", filters.buyer_id);
  if (filters.kind) builder = builder.eq("kind", filters.kind);

  const [rows, choices] = await Promise.all([builder, loadFilterChoices(supabase, date)]);
  if (rows.error) return { ok: false, error: rows.error };
  if (!choices.ok) return choices;

  return {
    ok: true,
    value: {
      business_date: date,
      page,
      page_size: LIST_PAGE_SIZE,
      total: rows.count ?? 0,
      rows: (rows.data as unknown as RawTrade[]).map(toListItem),
      filters: choices.value,
    },
  };
}

function toListItem(row: RawTrade): TradeListItem {
  const qty = Number(row.qty);
  return {
    id: row.id,
    trade_code: row.trade_code,
    business_date: row.business_date,
    kind: row.kind,
    qty,
    unit_price: row.unit_price,
    amount: tradeAmount(qty, row.unit_price),
    result_time: row.result_time,
    lot: row.lot
      ? { id: row.lot.id, lot_code: row.lot.lot_code, item_name: row.lot.item?.name ?? null, unit: row.lot.unit, unit_decimals: row.lot.unit_info?.decimal_places ?? 0 }
      : null,
    buyer: row.buyer,
  };
}

/**
 * A4 filter choices: the distinct lots and buyers that have a trade on the day. Each list is
 * filtered, ordered and bounded in the database (the `trades!inner()` embed keeps only parents with
 * a trade that day and returns no trade rows), so a busy day never loads every trade.
 */
async function loadFilterChoices(supabase: SessionSupabase, date: string): Promise<Lookup<TradeListPage["filters"]>> {
  const [lots, buyers] = await Promise.all([
    supabase
      .from("lots")
      .select("id, lot_code, trades!inner()")
      .eq("trades.business_date", date)
      .order("lot_code")
      .limit(FILTER_CHOICES_MAX_ROWS),
    supabase
      .from("participants")
      .select("id, code, name, trades!inner()")
      .eq("trades.business_date", date)
      .order("code")
      .limit(FILTER_CHOICES_MAX_ROWS),
  ]);
  if (lots.error) return { ok: false, error: lots.error };
  if (buyers.error) return { ok: false, error: buyers.error };
  return {
    ok: true,
    value: {
      lots: (lots.data as unknown as { id: string; lot_code: string }[]).map(({ id, lot_code }) => ({ id, lot_code })),
      buyers: (buyers.data as unknown as { id: string; code: string; name: string }[]).map(({ id, code, name }) => ({ id, code, name })),
    },
  };
}
