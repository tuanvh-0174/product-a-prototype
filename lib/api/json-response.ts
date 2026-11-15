import { NextResponse } from "next/server";
import type { Locale } from "@/lib/i18n/config";
import { MESSAGES } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/server";
import { createT } from "@/lib/i18n/translate";
import type { ApiErrorCode } from "@/lib/i18n/types";
import type { MessageRef } from "@/lib/i18n/zod-issue-message";
import { SupabaseConfigError } from "@/lib/supabase/supabase-env";

/** Every API error body has this shape: `{ error: { code, message } }`. Only `message` is localized. */
export type ApiErrorBody = { error: { code: string; message: string } };
export type ApiSuccessBody<T> = { data: T };

export function ok<T>(data: T, status = 200): NextResponse<ApiSuccessBody<T>> {
  return NextResponse.json({ data }, { status });
}

/** Error response in an explicit locale (proxy.ts has the cookie but not the `cookies()` store). */
function failIn(locale: Locale, status: number, code: ApiErrorCode, message?: MessageRef): NextResponse<ApiErrorBody> {
  const t = createT(MESSAGES[locale]);
  const text = message ? t(message.key, message.params) : t(`apiErrors.${code}`);
  return NextResponse.json({ error: { code, message: text } }, { status });
}

/**
 * Error response in the locale of the current request. The message is looked up by `code`
 * (apiErrors); pass `message` only when one code needs several texts (apiDetails, validation).
 * The `code` and status never depend on the locale.
 */
export async function fail(status: number, code: ApiErrorCode, message?: MessageRef): Promise<NextResponse<ApiErrorBody>> {
  return failIn(await getLocale(), status, code, message);
}

/** 401 for a request without a valid session (proxy.ts gate; route guards use `fail`). */
export function unauthenticated(locale: Locale): NextResponse<ApiErrorBody> {
  return failIn(locale, 401, "UNAUTHENTICATED");
}

/** 503 when Supabase Auth cannot verify the session right now (proxy.ts gate; route guards use `fail`). */
export function authServiceUnavailable(locale: Locale): NextResponse<ApiErrorBody> {
  return failIn(locale, 503, "AUTH_SERVICE_UNAVAILABLE");
}

/**
 * 500 for an unexpected server-side failure. Details go to the server log
 * only; the client gets a generic message.
 */
export async function internalError(context: string, err: unknown): Promise<NextResponse<ApiErrorBody>> {
  if (err instanceof SupabaseConfigError) console.error(`[${context}] ${err.message}`);
  else console.error(`[${context}] unexpected error`, err);
  return fail(500, "INTERNAL_ERROR");
}
