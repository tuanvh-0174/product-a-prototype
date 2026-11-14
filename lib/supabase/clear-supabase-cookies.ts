import "server-only";
import { cookies } from "next/headers";

const SUPABASE_COOKIE_PREFIX = "sb-";

/**
 * Deletes every Supabase session cookie (`sb-*`) on the current response.
 * Fallback for login/logout when `auth.signOut()` fails, so the browser is
 * signed out either way (fails closed).
 */
export async function clearSupabaseCookies(): Promise<void> {
  const cookieStore = await cookies();
  for (const { name } of cookieStore.getAll()) {
    if (name.startsWith(SUPABASE_COOKIE_PREFIX)) cookieStore.delete(name);
  }
}
