import type { TradeKind } from "@/lib/trades/trade-record";

/**
 * F005 response shapes (snake_case, as in the technical spec), shared by the /api/deliveries*
 * routes and the delivery screens. Delivery status is a fixed value set shown through the
 * `enums` catalog; codes and names are DB data shown as stored.
 */

/** SM-001 in display order (A1 sorts 待機中 → 引渡し中 → 完了). Stored values. */
export const DELIVERY_STATUSES = ["待機中", "引渡し中", "完了"] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

/** A1 `status` query tokens (spec) → stored status. */
export const DELIVERY_STATUS_FILTERS = { waiting: "待機中", in_progress: "引渡し中", completed: "完了" } as const;
export type DeliveryStatusFilter = keyof typeof DELIVERY_STATUS_FILTERS;
export const DELIVERY_STATUS_FILTER_KEYS = Object.keys(DELIVERY_STATUS_FILTERS) as [DeliveryStatusFilter, ...DeliveryStatusFilter[]];

/** Safety cap of the list (one business day holds far fewer deliveries). */
export const DELIVERY_LIST_MAX_ROWS = 500;

/** A1 · one row of GET /api/deliveries (FR-002: remaining = trade qty − delivered). */
export type DeliveryListItem = {
  id: string;
  status: DeliveryStatus;
  delivered_qty: number;
  remaining_qty: number;
  trade_id: string;
  trade_code: string;
  trade_qty: number;
  business_date: string;
  lot_code: string | null;
  item_name: string | null;
  buyer_code: string | null;
  buyer_name: string | null;
  unit: string;
  unit_decimals: number;
};

export type DeliveryList = { business_date: string | null; rows: DeliveryListItem[]; truncated: boolean };

export type DeliveryPiece = { id: string; qty: number; recorded_at: string; recorded_by_name: string | null };

/** A2 · GET /api/deliveries/{id}: the row, its trade, the history (oldest first) and DEC-001 flags. */
export type DeliveryDetail = DeliveryListItem & {
  kind: TradeKind;
  unit_price: number;
  result_time: string;
  /** The trade's business day is 締め済み (BR-003): no writes, read-only notice. */
  day_locked: boolean;
  /** DEC-001: caller is ROLE-004, the day is open and the delivery is not 完了. */
  can_write: boolean;
  pieces: DeliveryPiece[];
};

/** A3-A5 answer: the delivery after the write. */
export type DeliveryWriteResult = { id: string; status: DeliveryStatus; delivered_qty: number };
