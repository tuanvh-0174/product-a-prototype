import { NextResponse } from "next/server";
import { SupabaseConfigError } from "@/lib/supabase/supabase-env";

/** Every API error body has this shape: `{ error: { code, message } }`. */
export type ApiErrorBody = { error: { code: string; message: string } };
export type ApiSuccessBody<T> = { data: T };

export function ok<T>(data: T, status = 200): NextResponse<ApiSuccessBody<T>> {
  return NextResponse.json({ data }, { status });
}

export function fail(status: number, code: string, message: string): NextResponse<ApiErrorBody> {
  return NextResponse.json({ error: { code, message } }, { status });
}

export const UNAUTHENTICATED_MESSAGE = "Bạn chưa đăng nhập hoặc phiên đăng nhập đã hết hạn";

/** 401 for a request without a valid session (proxy.ts gate and route guards). */
export function unauthenticated(): NextResponse<ApiErrorBody> {
  return fail(401, "UNAUTHENTICATED", UNAUTHENTICATED_MESSAGE);
}

/**
 * 500 for an unexpected server-side failure. Details go to the server log
 * only; the client gets a generic message.
 */
export function internalError(context: string, err: unknown): NextResponse<ApiErrorBody> {
  if (err instanceof SupabaseConfigError) {
    console.error(`[${context}] ${err.message}`);
    return fail(500, "CONFIG_ERROR", "Máy chủ chưa được cấu hình kết nối Supabase");
  }
  console.error(`[${context}] unexpected error`, err);
  return fail(500, "INTERNAL_ERROR", "Có lỗi xảy ra, hãy thử lại");
}
