import "server-only";

import { createClient } from "@supabase/supabase-js";
import { requireSupabasePublicEnv } from "./supabase-env";

/** Thrown when SUPABASE_SERVICE_ROLE_KEY is not configured on the server. */
export class SupabaseAdminConfigError extends Error {
  constructor() {
    super("SUPABASE_SERVICE_ROLE_KEY must be set on the server (see .env.example)");
    this.name = "SupabaseAdminConfigError";
  }
}

/**
 * Service-role Supabase client: bypasses RLS and can call the Auth admin API.
 * Server only (`server-only` breaks any client-bundle import). Allowed callers:
 * F001 A8 account creation (P3). Business data must never go through it: writes
 * made with it carry no auth.uid(), so audit_logs.actor would be null (F008 FR-602).
 * No session is stored or refreshed — each call creates a fresh, stateless client.
 */
export function createSupabaseAdminClient() {
  const { url } = requireSupabasePublicEnv();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!serviceRoleKey) throw new SupabaseAdminConfigError();

  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
