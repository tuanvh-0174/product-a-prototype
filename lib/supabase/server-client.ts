import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { requireSupabasePublicEnv } from "./supabase-env";

/**
 * Supabase client bound to the caller's session cookie, for route handlers and
 * Server Components. Queries run as the signed-in user, so RLS always applies.
 * Create one per request; never cache it in a module-level variable.
 */
export async function createSupabaseServerClient() {
  // Read cookies first: it marks the render as dynamic, so prerendering at
  // build time stops here instead of failing on missing env values.
  const cookieStore = await cookies();
  const { url, anonKey } = requireSupabasePublicEnv();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Server Components cannot write cookies. Route handlers can, and
          // proxy.ts refreshes the session cookie on every request, so a
          // refresh attempted during a Server Component render is safe to skip.
        }
      },
    },
  });
}
