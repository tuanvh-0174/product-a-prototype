import { fail, internalError, ok } from "@/lib/api/json-response";
import { createSupabaseServerClient } from "@/lib/supabase/server-client";

/**
 * A2 · POST /api/auth/logout — requires a session (proxy.ts returns 401 otherwise).
 * Ends only this browser's session (`scope: "local"`): demo accounts are shared
 * by several testers, and a global sign-out would end everyone's session.
 */
export async function POST() {
  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) {
      console.error("[auth/logout] sign-out failed:", error.name, error.status ?? "");
      return fail(503, "AUTH_UNAVAILABLE", "Không đăng xuất được, hãy thử lại");
    }
    return ok({ signedOut: true });
  } catch (err) {
    return internalError("auth/logout", err);
  }
}
