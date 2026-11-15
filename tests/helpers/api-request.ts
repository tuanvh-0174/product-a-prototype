/**
 * Plain fetch against the running app (TEST_BASE_URL): no Supabase client, no cookie mocking.
 * Redirects are not followed, so a 307 from proxy.ts stays visible to the test.
 */
export const BASE_URL = (process.env.TEST_BASE_URL || "http://localhost:3000").replace(/\/+$/, "");

export type ApiResponse = { status: number; body: unknown; headers: Headers };

type RequestOptions = {
  method?: "GET" | "POST";
  /** Session cookie header from loginAsDemoRole; omit for an anonymous request. */
  cookie?: string;
  /** Value of the `locale` cookie; omit to send none. */
  locale?: string;
  body?: unknown;
  /** Another server than TEST_BASE_URL (e.g. TEST_AUTH_DOWN_URL). */
  baseUrl?: string;
};

export async function apiRequest(path: string, options: RequestOptions = {}): Promise<ApiResponse> {
  const { method = "GET", cookie, locale, body, baseUrl = BASE_URL } = options;
  const headers: Record<string, string> = {};
  const cookies = [cookie, locale === undefined ? undefined : `locale=${locale}`].filter(Boolean);
  if (cookies.length > 0) headers.cookie = cookies.join("; ");
  if (body !== undefined) headers["content-type"] = "application/json";

  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual",
  });
  const text = await response.text();
  let parsed: unknown = text;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    // Not JSON: keep the raw text so a failing assertion shows what came back.
  }
  return { status: response.status, body: parsed, headers: response.headers };
}

function errorField(response: ApiResponse, field: "code" | "message"): string | undefined {
  const body = response.body as { error?: Record<string, unknown> } | null;
  const value = body?.error?.[field];
  return typeof value === "string" ? value : undefined;
}

/** `error.code` of a `{ error: { code, message } }` body. Tests assert on this, never on message text. */
export function errorCode(response: ApiResponse): string | undefined {
  return errorField(response, "code");
}

/** `error.message`, only for comparing two responses with each other (locale cases). */
export function errorMessage(response: ApiResponse): string | undefined {
  return errorField(response, "message");
}

/** `data` of a 2xx `{ data }` body; throws with the status so a broken fixture read is obvious. */
export function dataOf<T>(response: ApiResponse, what: string): T {
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`${what}: HTTP ${response.status} ${JSON.stringify(response.body)}`);
  }
  return (response.body as { data: T }).data;
}
