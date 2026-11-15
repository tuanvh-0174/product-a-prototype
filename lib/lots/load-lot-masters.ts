import "server-only";

import type { SessionSupabase } from "@/lib/auth/get-session-roles";
import type { LotMasters, LotUnit, MasterRef, RecordCandidate } from "./lot-record";

type Lookup<T> = { ok: true; value: T } | { ok: false; error: unknown };

type WholesalerRow = MasterRef & { valid_from: string; reference_date: string | null };

/**
 * A1 (FR-001): every master the lot screens need, read from the database under the caller's
 * RLS (never hard-coded). Wholesalers come from participants_effective (security_invoker,
 * effective status on D, B13): type 卸売業者, effective 有効 and already valid on D — the same
 * rule create_lot enforces (BR-003). Sorted by code; 記録候補 by sort_order (B22).
 */
export async function loadLotMasters(supabase: SessionSupabase): Promise<Lookup<LotMasters>> {
  const [day, wholesalers, items, packageTypes, units, candidates] = await Promise.all([
    supabase.rpc("current_business_date"),
    supabase
      .from("participants_effective")
      .select("id, code, name, valid_from, reference_date")
      .eq("type", "卸売業者")
      .eq("effective_status", "有効")
      .order("code"),
    supabase.from("items").select("id, code, name").order("code"),
    supabase.from("package_types").select("id, code, name").order("code"),
    supabase.from("units").select("code, name, decimal_places").order("code"),
    supabase.from("record_candidates").select("code, label").order("sort_order"),
  ]);
  const failed = [day, wholesalers, items, packageTypes, units, candidates].find((result) => result.error);
  if (failed?.error) return { ok: false, error: failed.error };

  const businessDate = typeof day.data === "string" ? day.data : null;
  const validWholesalers = (wholesalers.data as unknown as WholesalerRow[])
    .filter((row) => row.reference_date !== null && row.valid_from <= row.reference_date)
    .map(({ id, code, name }) => ({ id, code, name }));

  return {
    ok: true,
    value: {
      business_date: businessDate,
      wholesalers: validWholesalers,
      items: items.data as unknown as MasterRef[],
      package_types: packageTypes.data as unknown as MasterRef[],
      units: (units.data as unknown as LotUnit[]).map((unit) => ({ ...unit, decimal_places: Number(unit.decimal_places) })),
      record_candidates: candidates.data as unknown as RecordCandidate[],
    },
  };
}

/** BR-001 input for the shared intake schema: decimal_places of every unit, from the units master. */
export async function loadUnitDecimals(supabase: SessionSupabase): Promise<Lookup<Map<string, number>>> {
  const { data, error } = await supabase.from("units").select("code, decimal_places");
  if (error) return { ok: false, error };
  const rows = data as unknown as Pick<LotUnit, "code" | "decimal_places">[];
  return { ok: true, value: new Map(rows.map((row) => [row.code, Number(row.decimal_places)])) };
}
