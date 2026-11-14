/**
 * Browser-side call to this app's `/api/*` routes (the browser talks to nothing else).
 * Always resolves, never throws: success → { ok: true, data }; otherwise
 * { ok: false, status, code, message, locale }. `message` is the server's text in the request's
 * `locale`; it is empty for client-side failures (NETWORK_ERROR, UNKNOWN, ABORTED). Keep the
 * failure itself in state and turn it into text at render (useErrorText), so the text follows
 * a later language switch.
 *   401                    → full navigation to /login (session ended, FR-303)
 *   403 NO_ACTIVE_ROLE     → full reload: the app layout then shows "no active role" and sign-out
 * An aborted request resolves with code ABORTED; callers ignore it.
 */

import { LOCALE_COOKIE, resolveLocale, type Locale } from "@/lib/i18n/config";

export type ApiFailure = { ok: false; status: number; code: string; message: string; locale: Locale };
export type ApiResult<T> = { ok: true; status: number; data: T } | ApiFailure;

type CallOptions = { method?: "GET" | "POST" | "PATCH"; body?: unknown; signal?: AbortSignal };

export async function callApi<T>(path: string, options: CallOptions = {}): Promise<ApiResult<T>> {
  const { method = "GET", body, signal } = options;
  const locale = readLocaleCookie(); // what the server will use for this request
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      signal,
      cache: "no-store",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    return { ok: false, status: 0, code: signal?.aborted ? "ABORTED" : "NETWORK_ERROR", message: "", locale };
  }

  const payload: unknown = await response.json().catch(() => null);
  if (response.ok && isObject(payload) && "data" in payload) {
    return { ok: true, status: response.status, data: payload.data as T };
  }

  const failure = parseApiFailure(response.status, payload, locale);
  if (response.status === 401) window.location.replace("/login");
  else if (response.status === 403 && failure.code === "NO_ACTIVE_ROLE") window.location.reload();
  return failure;
}

/** Reads `{ error: { code, message } }` from a failed response body; any other shape → UNKNOWN, no message. */
export function parseApiFailure(status: number, payload: unknown, locale: Locale): ApiFailure {
  const error = isObject(payload) && isObject(payload.error) ? payload.error : {};
  const code = typeof error.code === "string" ? error.code : "UNKNOWN";
  const message = typeof error.message === "string" ? error.message : "";
  return { ok: false, status, code, message, locale };
}

/** The cookie the server reads the request's locale from (same allow-list, so same fallback). */
export function readLocaleCookie(): Locale {
  const entry = document.cookie.split("; ").find((part) => part.startsWith(`${LOCALE_COOKIE}=`));
  return resolveLocale(entry?.slice(LOCALE_COOKIE.length + 1));
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
