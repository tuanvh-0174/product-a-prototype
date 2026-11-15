import "server-only";

import { formatQtyWithUnit } from "@/components/lots/lot-format";
import type { SessionSupabase } from "@/lib/auth/get-session-roles";
import { getLocale, getT } from "@/lib/i18n/server";
import type { Translate } from "@/lib/i18n/translate";
import type { MessageKey } from "@/lib/i18n/types";
import type { MessageRef } from "@/lib/i18n/zod-issue-message";

/**
 * Extra context for two close_trade refusals, so the screen can say why (A2 DEC-002, BR-002):
 *   QTY_EXCEEDS_AVAILABLE → the lot's available quantity now;
 *   BUYER_NOT_ELIGIBLE    → the buyer's type, or its effective status on the business date and
 *                            validity period. The status comes from participant_effective_status
 *                            (the DB rule), never recomputed here; the RPC already decided.
 * Read after the RPC failed, under the caller's RLS; any failure here just means no detail
 * (the caller falls back to the plain catalog message for the code).
 */

function enumLabel(t: Translate, group: "participantStatus" | "participantType", value: string): string {
  const key = `enums.${group}.${value}`;
  const label = t(key as MessageKey);
  return label === key ? value : label;
}

export async function availableQtyDetail(supabase: SessionSupabase, lotId: string): Promise<MessageRef | null> {
  const { data, error } = await supabase
    .from("lots")
    .select("available_qty, unit, unit_info:units(decimal_places)")
    .eq("id", lotId)
    .maybeSingle();
  if (error || !data) return null;
  const lot = data as unknown as { available_qty: number | string; unit: string; unit_info: { decimal_places: number } | null };
  const [t, locale] = [await getT(), await getLocale()];
  const available = formatQtyWithUnit(t, locale, Number(lot.available_qty), lot.unit_info?.decimal_places ?? 0, lot.unit);
  return { key: "apiDetails.qtyExceedsAvailable", params: { available } };
}

export async function buyerDetail(supabase: SessionSupabase, buyerId: string, businessDate: string): Promise<MessageRef | null> {
  const { data, error } = await supabase
    .from("participants")
    .select("code, name, type, status, valid_from, valid_to")
    .eq("id", buyerId)
    .maybeSingle();
  if (error || !data) return null;
  const buyer = data as { code: string; name: string; type: string; status: string; valid_from: string; valid_to: string | null };
  const t = await getT();
  const name = `${buyer.code} ${buyer.name}`;
  if (buyer.type === "卸売業者") {
    return { key: "apiDetails.buyerWrongType", params: { name, type: enumLabel(t, "participantType", buyer.type) } };
  }

  const effective = await supabase.rpc("participant_effective_status", {
    p_status: buyer.status,
    p_valid_to: buyer.valid_to,
    d: businessDate,
  });
  if (effective.error || typeof effective.data !== "string") return null;
  return {
    key: "apiDetails.buyerNotEligible",
    params: {
      name,
      date: businessDate,
      status: enumLabel(t, "participantStatus", effective.data),
      from: buyer.valid_from,
      to: buyer.valid_to ?? "—",
    },
  };
}
