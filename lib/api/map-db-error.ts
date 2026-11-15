import type { NextResponse } from "next/server";
import type { ApiErrorCode } from "@/lib/i18n/types";
import { fail, internalError, type ApiErrorBody } from "./json-response";

/**
 * The one place where database errors become HTTP errors.
 *
 * Convention for RPC functions (SECURITY DEFINER): raise a business error as
 *   raise exception using errcode = 'P0001', message = '<APP_CODE>', detail = '<user message>';
 * `message` must be a key of APP_ERROR_CODES. The user-facing text comes from the catalog
 * (apiErrors, by code, in the request's locale): `detail` is never shown, so SQL holds no UI
 * text. A rule that needs its own message raises its own code (add it to APP_ERROR_CODES and
 * to apiErrors in all three locales).
 * Role checks may instead raise SQLSTATE '42501' (insufficient_privilege) → 403;
 * 42501 is also a missing GRANT (deploy bug), so it is logged before mapping.
 * Anything unmapped is a 500 and is logged; raw database text never reaches the client.
 */

type MappedStatus = 400 | 401 | 403 | 404 | 409 | 422;
type AppErrorSpec = { status: MappedStatus };

/** Business error codes an RPC may raise, with their HTTP status. Add feature codes (DAY_LOCKED, ...) here. */
export const APP_ERROR_CODES = {
  UNAUTHENTICATED: { status: 401 },
  FORBIDDEN: { status: 403 },
  NOT_FOUND: { status: 404 },
  CONFLICT: { status: 409 },
  INVALID_STATE: { status: 409 },
  VALIDATION_FAILED: { status: 422 },
  // F003 (migration 0014): create_lot BR-002 / BR-003, record_appraisal BR-005 / BR-008.
  DAY_NOT_OPEN: { status: 409 },
  INVALID_WHOLESALER: { status: 422 },
  LOT_FINALIZED: { status: 409 },
  STALE_LOT: { status: 409 },
  // F004 (migration 0015): close_trade BR-001..BR-003.
  DAY_LOCKED: { status: 409 },
  NO_BUSINESS_DAY: { status: 422 },
  LOT_NOT_TRADABLE: { status: 422 },
  BUYER_NOT_ELIGIBLE: { status: 422 },
  QTY_EXCEEDS_AVAILABLE: { status: 422 },
  // F005 (migration 0016): record_delivery_piece BR-001 / BR-004 (DAY_LOCKED, INVALID_STATE shared).
  OVER_REMAINING: { status: 422 },
  INVALID_QTY: { status: 422 },
  // F006 (migration 0017): confirm_reconciliation BR-002 / BR-004, lock_business_day BR-003
  // (DAY_LOCKED, NO_BUSINESS_DAY, INVALID_STATE, NOT_FOUND shared).
  NOT_LATEST_VERSION: { status: 409 },
  RECONCILIATION_STALE: { status: 409 },
  LOCK_CONDITIONS_NOT_MET: { status: 409 },
  NOTE_REQUIRED: { status: 422 },
  // F007 BR-002: malformed report date (raised by the route; listed so the status lives here).
  INVALID_DATE: { status: 400 },
} satisfies Partial<Record<ApiErrorCode, AppErrorSpec>>;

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

export type MappedDbError = { status: MappedStatus; code: AppErrorCode };

/** Shape of PostgrestError (supabase-js) without importing the class. */
type DbErrorLike = { code: string; message: string };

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
    return { status: APP_ERROR_CODES[appCode].status, code: appCode };
  }

  const appCode = SQLSTATE_TO_APP_CODE[err.code];
  if (!appCode) return null;
  if (err.code === "42501") console.warn("[db] 42501 insufficient_privilege (role check or missing GRANT):", err.message);
  return { status: APP_ERROR_CODES[appCode].status, code: appCode };
}

/** JSON error response for a database error; unmapped errors become a logged 500. */
export async function dbErrorResponse(context: string, err: unknown): Promise<NextResponse<ApiErrorBody>> {
  const mapped = mapDbError(err);
  if (!mapped) return internalError(context, err);
  return fail(mapped.status, mapped.code);
}
