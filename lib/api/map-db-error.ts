import type { NextResponse } from "next/server";
import { fail, internalError, UNAUTHENTICATED_MESSAGE, type ApiErrorBody } from "./json-response";

/**
 * The one place where database errors become HTTP errors.
 *
 * Convention for RPC functions (SECURITY DEFINER): raise a business error as
 *   raise exception using errcode = 'P0001', message = '<APP_CODE>', detail = '<user message>';
 * `message` must be a key of APP_ERROR_CODES; `detail` (optional) is shown to the user
 * verbatim, so it must be fixed user-facing text — never identifiers or row data.
 * Role checks may instead raise SQLSTATE '42501' (insufficient_privilege) → 403;
 * 42501 is also a missing GRANT (deploy bug), so it is logged before mapping.
 * Anything unmapped is a 500 and is logged; raw database text never reaches the client.
 */

type MappedStatus = 401 | 403 | 404 | 409 | 422;
type AppErrorSpec = { status: MappedStatus; message: string };

/** Business error codes an RPC may raise. Add feature codes (DAY_LOCKED, ...) here. */
export const APP_ERROR_CODES = {
  UNAUTHENTICATED: { status: 401, message: UNAUTHENTICATED_MESSAGE },
  FORBIDDEN: { status: 403, message: "Bạn không có quyền dùng chức năng này" },
  NOT_FOUND: { status: 404, message: "Không tìm thấy dữ liệu" },
  CONFLICT: { status: 409, message: "Dữ liệu bị trùng hoặc vừa bị người khác thay đổi" },
  INVALID_STATE: { status: 409, message: "Trạng thái hiện tại không cho phép thao tác này" },
  VALIDATION_FAILED: { status: 422, message: "Dữ liệu không hợp lệ" },
} satisfies Record<string, AppErrorSpec>;

export type AppErrorCode = keyof typeof APP_ERROR_CODES;

/** Postgres SQLSTATEs and PostgREST codes that map onto a generic app code. */
const SQLSTATE_TO_APP_CODE: Record<string, AppErrorCode> = {
  "42501": "FORBIDDEN", // insufficient_privilege: has_role() check, RLS write denial
  PGRST301: "UNAUTHENTICATED", // JWT could not be decoded / invalid
  PGRST302: "UNAUTHENTICATED", // anonymous access disabled
  PGRST303: "UNAUTHENTICATED", // JWT claims invalid or expired
  P0002: "NOT_FOUND", // no_data_found
  PGRST116: "NOT_FOUND", // .single() did not get exactly one row
  "23505": "CONFLICT", // unique_violation
  "40001": "CONFLICT", // serialization_failure: concurrent update, retry
  "40P01": "CONFLICT", // deadlock_detected: retry
  "23502": "VALIDATION_FAILED", // not_null_violation
  "23503": "VALIDATION_FAILED", // foreign_key_violation
  "23514": "VALIDATION_FAILED", // check_violation
  "22P02": "VALIDATION_FAILED", // invalid_text_representation (bad uuid / enum)
  "22023": "VALIDATION_FAILED", // invalid_parameter_value
  "22001": "VALIDATION_FAILED", // string_data_right_truncation
  "22003": "VALIDATION_FAILED", // numeric_value_out_of_range
};

const RAISE_EXCEPTION = "P0001";

export type MappedDbError = { status: MappedStatus; code: AppErrorCode; message: string };

/** Shape of PostgrestError (supabase-js) without importing the class. */
type DbErrorLike = { code: string; message: string; details?: string | null };

function isDbErrorLike(err: unknown): err is DbErrorLike {
  if (typeof err !== "object" || err === null) return false;
  const candidate = err as Record<string, unknown>;
  return typeof candidate.code === "string" && typeof candidate.message === "string";
}

function isAppErrorCode(value: string): value is AppErrorCode {
  return Object.hasOwn(APP_ERROR_CODES, value);
}

/** Maps a database error to an API error, or returns null when it is not mappable. */
export function mapDbError(err: unknown): MappedDbError | null {
  if (!isDbErrorLike(err)) return null;

  if (err.code === RAISE_EXCEPTION) {
    const appCode = err.message.trim();
    if (!isAppErrorCode(appCode)) return null;
    const detail = err.details?.trim();
    const spec = APP_ERROR_CODES[appCode];
    return { status: spec.status, code: appCode, message: detail || spec.message };
  }

  const appCode = SQLSTATE_TO_APP_CODE[err.code];
  if (!appCode) return null;
  if (err.code === "42501") console.warn("[db] 42501 insufficient_privilege (role check or missing GRANT):", err.message);
  const spec = APP_ERROR_CODES[appCode];
  return { status: spec.status, code: appCode, message: spec.message };
}

/** JSON error response for a database error; unmapped errors become a logged 500. */
export function dbErrorResponse(context: string, err: unknown): NextResponse<ApiErrorBody> {
  const mapped = mapDbError(err);
  if (!mapped) return internalError(context, err);
  return fail(mapped.status, mapped.code, mapped.message);
}
