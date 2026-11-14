import "server-only";

import type { SessionSupabase } from "@/lib/auth/get-session-roles";
import { DETAIL_COLUMNS, PARTICIPANT_VIEW, type ParticipantDetail } from "./participant-record";

type DetailLookup =
  | { ok: true; participant: ParticipantDetail | null }
  | { ok: false; error: unknown };

/**
 * Reads one participant (with effective status and D) under the caller's RLS.
 * `contact` is read (via the participant_contact RPC) only when `includeContact` is set
 * (DEC-001: ROLE-005 / ROLE-009); otherwise the key is absent from the result.
 * `participant: null` = not found.
 * Database errors are returned, not thrown, so callers map them with dbErrorResponse.
 */
export async function loadParticipantDetail(
  supabase: SessionSupabase,
  id: string,
  includeContact: boolean,
): Promise<DetailLookup> {
  const { data, error } = await supabase.from(PARTICIPANT_VIEW).select(DETAIL_COLUMNS).eq("id", id).maybeSingle();
  if (error) return { ok: false, error };
  if (!data) return { ok: true, participant: null };

  const participant = data as ParticipantDetail;
  if (!includeContact) return { ok: true, participant };

  // The column is closed to clients (migration 0012); the RPC re-checks ROLE-005/009 (42501).
  const { data: contact, error: contactError } = await supabase.rpc("participant_contact", { p_id: id });
  if (contactError) return { ok: false, error: contactError };
  return { ok: true, participant: { ...participant, contact: typeof contact === "string" ? contact : null } };
}

/** FR-403 pre-check: same instant, whatever the timestamp formatting. The UPDATE re-checks exactly. */
export function isSameInstant(a: string, b: string): boolean {
  const left = Date.parse(a);
  return !Number.isNaN(left) && left === Date.parse(b);
}
