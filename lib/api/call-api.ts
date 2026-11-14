/**
 * Browser-side call to this app's `/api/*` routes (the browser talks to nothing else).
 * Always resolves, never throws: success → { ok: true, data }; otherwise
 * { ok: false, status, code, message } with a Vietnamese message to show as is.
 *   401                    → full navigation to /login (session ended, FR-303)
 *   403 NO_ACTIVE_ROLE     → full reload: the app layout then shows "no active role" and sign-out
 * An aborted request resolves with code ABORTED; callers ignore it.
 */

export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; code: string; message: string };

type CallOptions = { method?: "GET" | "POST" | "PATCH"; body?: unknown; signal?: AbortSignal };

const RETRY_MESSAGE = "Không lấy được dữ liệu, hãy thử lại";
const NETWORK_MESSAGE = "Không kết nối được máy chủ, hãy thử lại";

export async function callApi<T>(path: string, options: CallOptions = {}): Promise<ApiResult<T>> {
  const { method = "GET", body, signal } = options;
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
    if (signal?.aborted) return { ok: false, status: 0, code: "ABORTED", message: "" };
    return { ok: false, status: 0, code: "NETWORK_ERROR", message: NETWORK_MESSAGE };
  }

  const payload: unknown = await response.json().catch(() => null);
  if (response.ok && isObject(payload) && "data" in payload) {
    return { ok: true, status: response.status, data: payload.data as T };
  }

  const error = isObject(payload) && isObject(payload.error) ? payload.error : {};
  const code = typeof error.code === "string" ? error.code : "UNKNOWN";
  const message = typeof error.message === "string" && error.message ? error.message : RETRY_MESSAGE;

  if (response.status === 401) window.location.replace("/login");
  else if (response.status === 403 && code === "NO_ACTIVE_ROLE") window.location.reload();
  return { ok: false, status: response.status, code, message };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
