import { cookies } from "next/headers";
import { internalError, ok } from "@/lib/api/json-response";
import { createSupabaseServerClient } from "@/lib/supabase/server-client";

const SUPABASE_COOKIE_PREFIX = "sb-";

/**
 * A2 · POST /api/auth/logout — requires a session (proxy.ts returns 401 otherwise).
 * Ends only this browser's session (`scope: "local"`): demo accounts are shared
 * by several testers, and a global sign-out would end everyone's session.
 * Fails closed: if Supabase cannot be reached, the session cookies are still
 * cleared so the browser is signed out either way.
 */
export async function POST() {
  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) {
      console.error("[auth/logout] sign-out failed, clearing cookies locally:", error.name, error.status ?? "");
      await clearSupabaseCookies();
    }
    return ok({ signedOut: true });
  } catch (err) {
    await clearSupabaseCookies().catch(() => undefined);
    return internalError("auth/logout", err);
  }
}

async function clearSupabaseCookies() {
  const cookieStore = await cookies();
  for (const { name } of cookieStore.getAll()) {
    if (name.startsWith(SUPABASE_COOKIE_PREFIX)) cookieStore.delete(name);
  }
}
