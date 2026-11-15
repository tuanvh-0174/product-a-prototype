import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { isAuthServiceUnavailable } from "@/lib/auth/auth-service-unavailable";
import { readSupabasePublicEnv } from "./supabase-env";

export type ProxySession = {
  /** Pass-through response carrying refreshed session cookies and no-cache headers. */
  response: NextResponse;
  /** User verified against Supabase Auth, or null when there is no valid session. */
  user: User | null;
  /** Supabase Auth could not answer (network, 5xx, 429): the session is unknown, not missing. */
  authUnavailable: boolean;
};

/**
 * Refreshes the Supabase session cookie and verifies the user for proxy.ts.
 * Uses auth.getUser(), which revalidates the token with Supabase Auth;
 * getSession() only decodes the cookie and must not be trusted on the server.
 * Any failure yields `user: null`, so the gate always fails closed; when Auth itself is
 * unreachable (or the check throws) `authUnavailable` tells proxy.ts to answer 503, not 401.
 */
export async function updateSession(request: NextRequest): Promise<ProxySession> {
  let response = NextResponse.next({ request });

  const env = readSupabasePublicEnv();
  if (!env) {
    console.error("[proxy] Supabase env is missing; treating request as signed out");
    return { response, user: null, authUnavailable: false };
  }

  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        // Refreshed cookies go on the request (seen by the page/route being
        // rendered) and on the response (stored by the browser).
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        // Cache-Control/Expires/Pragma: keeps CDNs from caching a session cookie.
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });

  // Nothing may run between createServerClient and getUser: the refresh
  // triggered here is what keeps the session alive.
  try {
    const { data, error } = await supabase.auth.getUser();
    if (error && error.name !== "AuthSessionMissingError") {
      console.warn("[proxy] session check failed:", error.name, error.status ?? "");
    }
    return { response, user: data.user ?? null, authUnavailable: error !== null && isAuthServiceUnavailable(error) };
  } catch (err) {
    console.error("[proxy] session check threw; answering 503", err);
    return { response, user: null, authUnavailable: true };
  }
}

/** Copies refreshed session cookies and cache headers onto a redirect/error response. */
export function carrySession(from: NextResponse, to: NextResponse): NextResponse {
  for (const cookie of from.cookies.getAll()) to.cookies.set(cookie);
  for (const key of ["cache-control", "expires", "pragma"]) {
    const value = from.headers.get(key);
    if (value) to.headers.set(key, value);
  }
  return to;
}
