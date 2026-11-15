import { isAuthRetryableFetchError, type AuthError } from "@supabase/supabase-js";

/**
 * Tells "Supabase Auth could not answer" apart from "there is no valid session" (P5 finding).
 * Unavailable = supabase-js AuthRetryableFetchError (network failure, timeout, 502/503/504) or any
 * other 5xx / 429 answer: the session is then UNKNOWN, so the API answers 503
 * AUTH_SERVICE_UNAVAILABLE and the session cookies stay. Only a missing, expired or rejected
 * session (AuthSessionMissingError, other 4xx) is a 401, which signs the browser out (FR-303).
 * Pure (no server-only): shared by proxy.ts and getSessionRoles.
 */
export function isAuthServiceUnavailable(error: AuthError): boolean {
  if (isAuthRetryableFetchError(error)) return true;
  const status = error.status ?? 0;
  return status >= 500 || status === 429;
}

/** Thrown by getSessionRoles when Supabase Auth is unavailable; requireRole maps it to 503. */
export class AuthServiceUnavailableError extends Error {
  constructor(cause: AuthError) {
    super(`Supabase Auth unavailable: ${cause.name} ${cause.status ?? ""}`.trim());
    this.name = "AuthServiceUnavailableError";
  }
}
