import "server-only";

import type { SessionSupabase } from "@/lib/auth/get-session-roles";
import { hasAnyRole, type RoleCode } from "@/lib/auth/role-menu";
import { resolveBusinessDate } from "@/lib/trades/trade-queries";
import type { TradeKind } from "@/lib/trades/trade-record";
import { DELIVERY_ACCESS } from "./delivery-access";
import {
  DELIVERY_LIST_MAX_ROWS,
  DELIVERY_STATUSES,
  type DeliveryDetail,
  type DeliveryList,
  type DeliveryListItem,
  type DeliveryStatus,
} from "./delivery-record";

/**
 * F005 reads (A1 list, A2 detail) under the caller's session, so RLS applies to deliveries,
 * trades, lots, participants and profiles. Columns are always listed (P3 rule: no `*`, no
 * whole-row participants / profiles embeds). The trade's business day comes from the
 * trades → business_days foreign key, so the lock flag needs no second query.
 */

type Lookup<T> = { ok: true; value: T } | { ok: false; error: unknown };

const CORE_COLUMNS =
  "id, status, delivered_qty, " +
  "trade:trades!inner(id, trade_code, business_date, qty, kind, unit_price, result_time, day:business_days(status), " +
  "lot:lots(lot_code, unit, item:items(name), unit_info:units(decimal_places)), buyer:participants(code, name))";
const DETAIL_COLUMNS = `${CORE_COLUMNS}, delivery_records(id, qty, recorded_at, recorder:profiles(display_name))`;

type RawCore = {
  id: string;
  status: DeliveryStatus;
  delivered_qty: number | string;
  trade: {
    id: string;
    trade_code: string;
    business_date: string;
    qty: number | string;
    kind: TradeKind;
    unit_price: number;
    result_time: string;
    day: { status: string } | null;
    lot: { lot_code: string; unit: string; item: { name: string } | null; unit_info: { decimal_places: number } | null } | null;
    buyer: { code: string; name: string } | null;
  };
};
type RawPiece = { id: string; qty: number | string; recorded_at: string; recorder: { display_name: string } | null };
type RawDetail = RawCore & { delivery_records: RawPiece[] };

/** A1: the deliveries of one business day (default: current), 待機中 → 引渡し中 → 完了, then trade code. */
export async function listDeliveries(
  supabase: SessionSupabase,
  filters: { date?: string; status?: DeliveryStatus },
): Promise<Lookup<DeliveryList>> {
  const day = await resolveBusinessDate(supabase, filters.date);
  if (!day.ok) return day;
  if (!day.value) return { ok: true, value: { business_date: null, rows: [], truncated: false } };

  // Ordered in the database BEFORE the limit, so the rows kept are the first ones of the display
  // order. status DESC is 待機中 → 引渡し中 → 完了 under the database collation (en_US.UTF-8); the
  // sort below stays the display authority, this order only decides which rows survive the limit.
  let builder = supabase
    .from("deliveries")
    .select(CORE_COLUMNS)
    .eq("trade.business_date", day.value)
    .order("status", { ascending: false })
    .order("trade(trade_code)")
    .limit(DELIVERY_LIST_MAX_ROWS);
  if (filters.status) builder = builder.eq("status", filters.status);
  const { data, error } = await builder;
  if (error) return { ok: false, error };

  const rows = (data as unknown as RawCore[]).map(toListItem);
  rows.sort(
    (a, b) =>
      DELIVERY_STATUSES.indexOf(a.status) - DELIVERY_STATUSES.indexOf(b.status) || a.trade_code.localeCompare(b.trade_code),
  );
  return { ok: true, value: { business_date: day.value, rows, truncated: rows.length >= DELIVERY_LIST_MAX_ROWS } };
}

/** A2: one delivery with its pieces (oldest first) and the DEC-001 flags; `value: null` = not found. */
export async function loadDeliveryDetail(
  supabase: SessionSupabase,
  id: string,
  roles: readonly RoleCode[],
): Promise<Lookup<DeliveryDetail | null>> {
  const { data, error } = await supabase
    .from("deliveries")
    .select(DETAIL_COLUMNS)
    .eq("id", id)
    .order("recorded_at", { referencedTable: "delivery_records", ascending: true })
    .order("id", { referencedTable: "delivery_records", ascending: true })
    .maybeSingle();
  if (error) return { ok: false, error };
  if (!data) return { ok: true, value: null };

  const row = data as unknown as RawDetail;
  const item = toListItem(row);
  const dayLocked = row.trade.day?.status !== "未締め";
  return {
    ok: true,
    value: {
      ...item,
      kind: row.trade.kind,
      unit_price: row.trade.unit_price,
      result_time: row.trade.result_time,
      day_locked: dayLocked,
      can_write: hasAnyRole(roles, DELIVERY_ACCESS.write) && !dayLocked && item.status !== "完了",
      pieces: row.delivery_records.map((piece) => ({
        id: piece.id,
        qty: Number(piece.qty),
        recorded_at: piece.recorded_at,
        recorded_by_name: piece.recorder?.display_name ?? null,
      })),
    },
  };
}

function toListItem(row: RawCore): DeliveryListItem {
  const tradeQty = Number(row.trade.qty);
  const delivered = Number(row.delivered_qty);
  const lot = row.trade.lot;
  return {
    id: row.id,
    status: row.status,
    delivered_qty: delivered,
    // One decimal at most (numeric(12,1)): round away float noise such as 40 - 12.3.
    remaining_qty: Math.round((tradeQty - delivered) * 10) / 10,
    trade_id: row.trade.id,
    trade_code: row.trade.trade_code,
    trade_qty: tradeQty,
    business_date: row.trade.business_date,
    lot_code: lot?.lot_code ?? null,
    item_name: lot?.item?.name ?? null,
    buyer_code: row.trade.buyer?.code ?? null,
    buyer_name: row.trade.buyer?.name ?? null,
    unit: lot?.unit ?? "",
    unit_decimals: lot?.unit_info?.decimal_places ?? 0,
  };
}
