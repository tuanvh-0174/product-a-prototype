import "server-only";

import type { SessionSupabase } from "@/lib/auth/get-session-roles";
import { LIST_MAX_ROWS, type AppraisalRecord, type LotDetail, type LotListItem, type LotStatus, type MasterRef } from "./lot-record";

/**
 * F003 reads (A2 list, A3 detail) under the caller's session, so the RLS of lots, appraisals
 * and every embedded table applies. Columns are always listed (P3 rule: no `*`, no
 * `participants(*)` / `profiles(*)`): participants.contact and profiles.email are revoked.
 * Appraisals are ordered newest first by (appraised_at desc, id desc), the same order
 * record_appraisal uses for its BR-008 check, so [0] is always "the current result".
 * Database errors are returned, not thrown, so routes map them with dbErrorResponse.
 */

const CORE_COLUMNS =
  "id, lot_code, business_date, status, shipper, unit, initial_qty, available_qty, " +
  "wholesaler:participants(id, code, name), item:items(id, code, name), " +
  "package_type:package_types(id, code, name), unit_info:units(decimal_places)";
const LIST_COLUMNS = `${CORE_COLUMNS}, appraisals(result_code, appraised_at, candidate:record_candidates(label))`;
const DETAIL_COLUMNS =
  `${CORE_COLUMNS}, created_at, creator:profiles(display_name), ` +
  "appraisals(id, result_code, note, appraised_at, candidate:record_candidates(label), appraiser:profiles(display_name))";

type RawCore = {
  id: string;
  lot_code: string;
  business_date: string;
  status: LotStatus;
  shipper: string;
  unit: string;
  initial_qty: number | string;
  available_qty: number | string;
  wholesaler: MasterRef | null;
  item: MasterRef | null;
  package_type: MasterRef | null;
  unit_info: { decimal_places: number } | null;
};
type RawAppraisal = {
  id: string;
  result_code: string;
  note: string | null;
  appraised_at: string;
  candidate: { label: string } | null;
  appraiser: { display_name: string } | null;
};
type RawListRow = RawCore & { appraisals: Pick<RawAppraisal, "result_code" | "appraised_at" | "candidate">[] };
type RawDetailRow = RawCore & { created_at: string; creator: { display_name: string } | null; appraisals: RawAppraisal[] };

export type LotListFilters = { business_date?: string; status?: LotStatus; wholesaler_id?: string; item_id?: string };

type Lookup<T> = { ok: true; value: T } | { ok: false; error: unknown };

/** A2: filters combine with AND (FR-201); newest lots first, at most LIST_MAX_ROWS. */
export async function listLots(supabase: SessionSupabase, filters: LotListFilters): Promise<Lookup<LotListItem[]>> {
  let builder = supabase
    .from("lots")
    .select(LIST_COLUMNS)
    .order("created_at", { ascending: false })
    .order("appraised_at", { referencedTable: "appraisals", ascending: false })
    .order("id", { referencedTable: "appraisals", ascending: false })
    .limit(1, { referencedTable: "appraisals" })
    .limit(LIST_MAX_ROWS);
  if (filters.business_date) builder = builder.eq("business_date", filters.business_date);
  if (filters.status) builder = builder.eq("status", filters.status);
  if (filters.wholesaler_id) builder = builder.eq("wholesaler_id", filters.wholesaler_id);
  if (filters.item_id) builder = builder.eq("item_id", filters.item_id);

  const { data, error } = await builder;
  if (error) return { ok: false, error };
  return { ok: true, value: (data as unknown as RawListRow[]).map(toListItem) };
}

/** A3: one lot with its whole appraisal history; `value: null` = not found (or hidden by RLS). */
export async function loadLotDetail(supabase: SessionSupabase, id: string): Promise<Lookup<LotDetail | null>> {
  const { data, error } = await supabase
    .from("lots")
    .select(DETAIL_COLUMNS)
    .eq("id", id)
    .order("appraised_at", { referencedTable: "appraisals", ascending: false })
    .order("id", { referencedTable: "appraisals", ascending: false })
    .maybeSingle();
  if (error) return { ok: false, error };
  return { ok: true, value: data ? toDetail(data as unknown as RawDetailRow) : null };
}

function toCore(row: RawCore) {
  return {
    id: row.id,
    lot_code: row.lot_code,
    business_date: row.business_date,
    status: row.status,
    shipper: row.shipper,
    unit: row.unit,
    unit_decimals: row.unit_info?.decimal_places ?? 0,
    initial_qty: Number(row.initial_qty),
    available_qty: Number(row.available_qty),
    wholesaler: row.wholesaler,
    item: row.item,
    package_type: row.package_type,
  };
}

function toListItem(row: RawListRow): LotListItem {
  const latest = row.appraisals[0];
  return {
    ...toCore(row),
    current_appraisal: latest
      ? { result_code: latest.result_code, result_label: latest.candidate?.label ?? latest.result_code, appraised_at: latest.appraised_at }
      : null,
  };
}

function toDetail(row: RawDetailRow): LotDetail {
  return {
    ...toCore(row),
    created_at: row.created_at,
    created_by_name: row.creator?.display_name ?? null,
    appraisals: row.appraisals.map(toAppraisal),
  };
}

function toAppraisal(row: RawAppraisal): AppraisalRecord {
  return {
    id: row.id,
    result_code: row.result_code,
    result_label: row.candidate?.label ?? row.result_code,
    note: row.note,
    appraised_by_name: row.appraiser?.display_name ?? null,
    appraised_at: row.appraised_at,
  };
}
