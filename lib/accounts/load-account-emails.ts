import type { SessionSupabase } from "@/lib/auth/get-session-roles";

/**
 * profiles.email is closed at the column level (0013, B17). This is the only read path:
 * the account_emails RPC, which raises 42501 unless the caller holds ROLE-007 / ROLE-009.
 * `ids` omitted = every account (A4 list); otherwise only those ids (A5 detail, A9).
 */
export async function loadAccountEmails(
  supabase: SessionSupabase,
  ids?: string[],
): Promise<{ emails: Map<string, string> } | { error: { code?: string; message: string } }> {
  const { data, error } = await supabase.rpc("account_emails", { p_ids: ids ?? null });
  if (error) return { error };
  const rows = (data ?? []) as { id: string; email: string }[];
  return { emails: new Map(rows.map((row) => [row.id, row.email])) };
}
