import type { AuthError } from "@supabase/supabase-js";
import { fail, internalError, ok } from "@/lib/api/json-response";
import { readJsonBody } from "@/lib/api/read-json-body";
import { createSupabaseServerClient } from "@/lib/supabase/server-client";
import { loginSchema } from "@/lib/validation/login-schema";

/**
 * A1 · POST /api/auth/login — public (the only API exception in proxy.ts).
 * Signs in with email + password; the server client writes the session cookie.
 * BR-005: no failed-attempt counter and no MFA (mock); each wrong password is
 * simply rejected. Wrong email and wrong password get the same 401 (FR-201).
 */
export async function POST(request: Request) {
  const body = await readJsonBody(request, loginSchema);
  if (!body.ok) return body.response;

  try {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword(body.data);
    if (error) return signInFailure(error);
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
