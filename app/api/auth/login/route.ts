import { createClient } from "@supabase/supabase-js";
import type { AuthError } from "@supabase/supabase-js";
import { fail, internalError, ok } from "@/lib/api/json-response";
import { readJsonBody } from "@/lib/api/read-json-body";
import { clearSupabaseCookies } from "@/lib/supabase/clear-supabase-cookies";
import { createSupabaseServerClient } from "@/lib/supabase/server-client";
import { requireSupabasePublicEnv } from "@/lib/supabase/supabase-env";
import { loginSchema } from "@/lib/validation/login-schema";

type ServerClient = Awaited<ReturnType<typeof createSupabaseServerClient>>;

/** BR-001: a role counts only while its user_roles.status is 付与. */
const ACTIVE_ROLE_STATUS = "付与";
const NO_ACTIVE_ROLE_MESSAGE = "Tài khoản chưa có vai trò hiệu lực";

/**
 * A1 · POST /api/auth/login — public (the only API exception in proxy.ts).
 * Signs in with email + password; the server client writes the session cookie.
 * BR-005: no failed-attempt counter and no MFA (mock); each wrong password is
 * simply rejected. Wrong email and wrong password get the same 401 (FR-201).
 * DEC-002 / BR-001: valid credentials but no 付与 role → signed out at once, 403
 * (FR-202). Any failure after sign-in also ends the session (fails closed).
 */
export async function POST(request: Request) {
  const body = await readJsonBody(request, loginSchema);
  if (!body.ok) return body.response;

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword(body.data);
    if (error) return signInFailure(error);

    let activeRoles: number;
    try {
      activeRoles = await countActiveRoles(data.session.access_token, data.user.id);
    } catch (err) {
      await endSession(supabase);
      return internalError("auth/login role check", err);
    }
    if (activeRoles === 0) {
      await endSession(supabase);
      return fail(403, "NO_ACTIVE_ROLE", NO_ACTIVE_ROLE_MESSAGE);
    }
    return ok({ signedIn: true });
  } catch (err) {
    return internalError("auth/login", err);
  }
}

/** Any client-side auth rejection is reported generically, so no field or account state leaks. */
function signInFailure(error: AuthError) {
  const status = error.status ?? 0;
  if (status >= 400 && status < 500 && status !== 429) {
    return fail(401, "INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng");
  }
  console.error("[auth/login] Supabase Auth unavailable:", error.name, status || "no status");
  return fail(503, "AUTH_UNAVAILABLE", "Không đăng nhập được, hãy thử lại");
}

/**
 * Number of 付与 roles of the user, read under RLS (a user sees its own rows) with
 * the access token just issued. That token is passed explicitly instead of relying
 * on the cookie client reading back, within this same request, the cookie it has
 * only just written.
 */
async function countActiveRoles(accessToken: string, userId: string): Promise<number> {
  const { url, anonKey } = requireSupabasePublicEnv();
  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { count, error } = await userClient
    .from("user_roles")
    .select("role_code", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("status", ACTIVE_ROLE_STATUS);
  if (error) throw new Error(`user_roles lookup failed: ${error.code} ${error.message}`);
  if (count === null) throw new Error("user_roles lookup returned no count");
  return count;
}

/**
 * Ends the session created by this request. Like logout, it fails closed: if
 * Supabase cannot be reached, the session cookies are cleared locally anyway.
 */
async function endSession(supabase: ServerClient) {
  try {
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (!error) return;
    console.error("[auth/login] sign-out after rejected login failed, clearing cookies:", error.name, error.status ?? "");
  } catch (err) {
    console.error("[auth/login] sign-out after rejected login threw, clearing cookies", err);
  }
  await clearSupabaseCookies();
}
