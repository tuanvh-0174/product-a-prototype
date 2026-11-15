import { beforeAll, describe, expect, it } from "vitest";
import { apiRequest, errorCode } from "../helpers/api-request";
import { loginAsDemoRole } from "../helpers/login-as-demo-role";

/**
 * Supabase Auth unreachable → 503, never a sign-out (P5 finding: a flapping Auth answered 401 and
 * the browser went to /login). Opt-in: set TEST_AUTH_DOWN_URL to a second server of the SAME build
 * whose outbound network is cut, e.g.
 *   NODE_USE_ENV_PROXY=1 HTTPS_PROXY=http://127.0.0.1:9 npx next start -p 3301
 * The session is created on the healthy TEST_BASE_URL and replayed against it. Skipped otherwise.
 */
const DOWN_URL = process.env.TEST_AUTH_DOWN_URL?.replace(/\/+$/, "");

/** Set-Cookie headers that would delete a Supabase session cookie. */
const clearedSessionCookies = (headers: Headers) =>
  headers.getSetCookie().filter((value) => value.startsWith("sb-") && /max-age=0/i.test(value));

describe.skipIf(!DOWN_URL)("Supabase Auth unreachable (TEST_AUTH_DOWN_URL)", () => {
  let cookie = "";

  beforeAll(async () => {
    cookie = await loginAsDemoRole("005");
  });

  it("API with a session → 503 AUTH_SERVICE_UNAVAILABLE and the session cookies are kept", async () => {
    const response = await apiRequest("/api/me", { cookie, baseUrl: DOWN_URL });

    expect(response.status).toBe(503);
    expect(errorCode(response)).toBe("AUTH_SERVICE_UNAVAILABLE");
    expect(clearedSessionCookies(response.headers)).toEqual([]);
  });

  it("page with a session → 503, no redirect to /login", async () => {
    const response = await apiRequest("/", { cookie, baseUrl: DOWN_URL });

    expect(response.status).toBe(503);
    expect(response.headers.get("location")).toBeNull();
  });

  it("API without a session → still 401 UNAUTHENTICATED", async () => {
    const response = await apiRequest("/api/me", { baseUrl: DOWN_URL });

    expect(response.status).toBe(401);
    expect(errorCode(response)).toBe("UNAUTHENTICATED");
  });
});
