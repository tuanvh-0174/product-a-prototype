/**
 * F003 response shapes (snake_case, as in the technical spec), shared by the /api/lots*
 * routes and the lot screens. Master names (items, package types, 記録候補 labels,
 * wholesaler names) are DB data and shown as stored; lot status and unit codes are fixed
 * value sets shown through the `enums` catalog.
 */

/** SM-001 (A1: no 公開). Stored values; never compared by their translated label. */
export const LOT_STATUSES = ["受付", "下見済", "確定"] as const;
export type LotStatus = (typeof LOT_STATUSES)[number];

/** §4.6 LIST_MAX_ROWS: the list returns at most this many lots, newest first. */
export const LIST_MAX_ROWS = 100;

export type MasterRef = { id: string; code: string; name: string };

export type LotUnit = { code: string; name: string; decimal_places: number };

export type RecordCandidate = { code: string; label: string };

/** A1 · GET /api/lot-masters (FR-001). */
export type LotMasters = {
  /** Current business date D (latest 未締め, B1); null when no day is open (intake blocked, BR-002). */
  business_date: string | null;
  /** 卸売業者 with effective status 有効 on D (BR-003). */
  wholesalers: MasterRef[];
  items: MasterRef[];
  package_types: MasterRef[];
  units: LotUnit[];
  record_candidates: RecordCandidate[];
};

type LotCore = {
  id: string;
  lot_code: string;
  business_date: string;
  status: LotStatus;
  shipper: string;
  /** units.code; `unit_decimals` is that unit's decimal_places (BR-001), for display. */
  unit: string;
  unit_decimals: number;
  initial_qty: number;
  /** BR-004: initial_qty minus closed trades; written only by create_lot / close_trade. */
  available_qty: number;
  /** null only if the caller's RLS hides the referenced row. */
  wholesaler: MasterRef | null;
  item: MasterRef | null;
  package_type: MasterRef | null;
};

/** A2 · one row of GET /api/lots (FR-202). */
export type LotListItem = LotCore & {
  /** Newest appraisal (BR-007); null = not appraised yet. */
  current_appraisal: { result_code: string; result_label: string; appraised_at: string } | null;
};

export type AppraisalRecord = {
  id: string;
  result_code: string;
  result_label: string;
  note: string | null;
  appraised_by_name: string | null;
  appraised_at: string;
};

/** A3 · GET /api/lots/{id} (FR-221 / FR-222). */
export type LotDetail = LotCore & {
  created_at: string;
  created_by_name: string | null;
  /** Newest first (appraised_at desc, id desc — the RPC's order); [0] is the current result. */
  appraisals: AppraisalRecord[];
};

/** A4 · POST /api/lots: the new lot (full detail, or just these two keys if the reload failed). */
export type LotCreated = Pick<LotDetail, "id" | "lot_code"> & Partial<LotDetail>;

/** A5 · POST /api/lots/{id}/appraisals answer. */
export type AppraisalCreated = { id: string; appraised_at: string };
