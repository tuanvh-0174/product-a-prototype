/**
 * Public Supabase settings (URL + anon key), read lazily so `next build`
 * succeeds without them. Next inlines NEXT_PUBLIC_* values present at build
 * time (server bundles too), so rebuild after changing them. RLS applies to every client built from
 * these values. The service-role key is never read here.
 */
export type SupabasePublicEnv = { url: string; anonKey: string };

export class SupabaseConfigError extends Error {
  constructor() {
    super(
      "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set (see .env.example)",
    );
    this.name = "SupabaseConfigError";
  }
}

/** Returns the settings, or null when either value is missing. */
export function readSupabasePublicEnv(): SupabasePublicEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  return url && anonKey ? { url, anonKey } : null;
}

/** Returns the settings or throws SupabaseConfigError. */
export function requireSupabasePublicEnv(): SupabasePublicEnv {
  const env = readSupabasePublicEnv();
  if (!env) throw new SupabaseConfigError();
  return env;
}
