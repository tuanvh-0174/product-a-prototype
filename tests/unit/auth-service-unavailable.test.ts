import { AuthApiError, AuthRetryableFetchError, AuthSessionMissingError } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { isAuthServiceUnavailable } from "@/lib/auth/auth-service-unavailable";

/**
 * The one decision both gates share (proxy.ts and requireRole via getSessionRoles): 503 when
 * Supabase Auth could not answer, 401 when the session is missing or rejected. The route-level
 * path cannot be reached over HTTP (proxy.ts answers first), so the table is pinned here.
 */
describe("isAuthServiceUnavailable", () => {
  it.each([
    ["network failure", new AuthRetryableFetchError("fetch failed", 0)],
    ["gateway timeout", new AuthRetryableFetchError("Gateway Timeout", 504)],
    ["Auth 500", new AuthApiError("unexpected failure", 500, "unexpected_failure")],
    ["rate limited", new AuthApiError("rate limit", 429, "over_request_rate_limit")],
  ])("%s → unavailable (503)", (_label, error) => {
    expect(isAuthServiceUnavailable(error)).toBe(true);
  });

  it.each([
    ["no session cookie", new AuthSessionMissingError()],
    ["invalid JWT", new AuthApiError("invalid JWT", 403, "bad_jwt")],
    ["expired refresh token", new AuthApiError("Invalid Refresh Token", 400, "refresh_token_not_found")],
  ])("%s → unauthenticated (401)", (_label, error) => {
    expect(isAuthServiceUnavailable(error)).toBe(false);
  });
});
