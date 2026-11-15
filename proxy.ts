import { NextResponse, type NextRequest } from "next/server";
import { authServiceUnavailable, unauthenticated } from "@/lib/api/json-response";
import { LOCALE_COOKIE, resolveLocale, type Locale } from "@/lib/i18n/config";
import { MESSAGES } from "@/lib/i18n/messages";
import { carrySession, updateSession } from "@/lib/supabase/proxy-session";

/**
 * A0 session gate (Next 16 `proxy.ts`, Node.js runtime), permissions.md §4 layer 1.
 * - No session: pages → 307 /login; /api/* → 401 { error: { code: "UNAUTHENTICATED", message } },
 *   the message in the locale cookie's language (validated by resolveLocale; default en).
 * - Supabase Auth unreachable (network, 5xx, 429): the session is unknown, so nothing is shown and
 *   nobody is signed out — /api/* → 503 AUTH_SERVICE_UNAVAILABLE, pages → 503 plain text. The
 *   session cookies stay, and the next request retries.
 * - Signed in and opening /login → 307 /.
 * - Public: /login and /api/auth/login only.
 * Role checks (403) are not done here; every route handler runs requireRole.
 */
const LOGIN_PATH = "/login";
const HOME_PATH = "/";
const PUBLIC_PATHS = new Set([LOGIN_PATH, "/api/auth/login"]);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const { response, user, authUnavailable } = await updateSession(request);

  if (user) {
    return pathname === LOGIN_PATH ? redirectTo(request, HOME_PATH, response) : response;
  }
  if (PUBLIC_PATHS.has(pathname)) return response;

  const locale = resolveLocale(request.cookies.get(LOCALE_COOKIE)?.value);
  const isApi = pathname === "/api" || pathname.startsWith("/api/");
  if (authUnavailable) {
    return carrySession(response, isApi ? authServiceUnavailable(locale) : unavailablePage(locale));
  }
  if (isApi) return carrySession(response, unauthenticated(locale));
  return redirectTo(request, LOGIN_PATH, response);
}

function redirectTo(request: NextRequest, path: string, session: NextResponse) {
  const url = request.nextUrl.clone();
  url.pathname = path;
  url.search = "";
  return carrySession(session, NextResponse.redirect(url));
}

/** Page answer while Supabase Auth is unreachable: one catalog line, no app content. */
function unavailablePage(locale: Locale) {
  return new NextResponse(MESSAGES[locale].apiErrors.AUTH_SERVICE_UNAVAILABLE, {
    status: 503,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

export const config = {
  matcher: [
    /*
     * Every path except Next build assets, image optimisation, the favicon and
     * single-segment public image files (e.g. /logo.png). Multi-segment paths
     * such as /api/x/y.png still pass through the gate.
     */
    "/((?!_next/static|_next/image|favicon\\.ico$|[^/]+\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
