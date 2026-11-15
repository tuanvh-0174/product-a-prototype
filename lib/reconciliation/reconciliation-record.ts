import type { BusinessDayStatus } from "@/lib/trades/trade-record";

export type { BusinessDayStatus };

/**
 * F006 response shapes (camelCase, as in the technical spec A1 / A4), shared by the routes and the
 * reconciliation / business-day screens. `lines` keep the snake_case keys of the stored jsonb
 * (§4.2), which reconciliation_lines (migration 0017) produces. Day status, sheet status and
 * blockers are fixed value sets shown through the catalogs.
 */

/** BR-003 blocker codes, as returned by reconciliation_blockers / lock_business_day. */
export const LOCK_BLOCKERS = ["NO_RECONCILIATION", "NOT_CONFIRMED", "RECONCILIATION_STALE"] as const;
export type LockBlocker = (typeof LOCK_BLOCKERS)[number];

export function isLockBlocker(value: string): value is LockBlocker {
  return (LOCK_BLOCKERS as readonly string[]).includes(value);
}

/** One group (buyer, unit) of the sheet (ALG-001). */
export type ReconciliationLine = {
  buyer_participant_id: string;
  buyer_code: string;
  buyer_name: string;
  unit: string;
  trade_count: number;
  trade_qty: number;
  delivered_qty: number;
  amount: number;
  diff_count: number;
};

export type BusinessDay = {
  date: string;
  status: BusinessDayStatus;
  /** Display name of the user who locked the day. */
  lockedBy: string | null;
  lockedAt: string | null;
};

/** The latest version of a day's sheet (B27: integer version, status 暫定, confirmed = checkedBy set). */
export type ReconciliationSheet = {
  id: string;
  businessDate: string;
  version: number;
  status: string;
  diffCount: number;
  lines: ReconciliationLine[];
  checkedBy: string | null;
  checkedAt: string | null;
  note: string | null;
  createdBy: string | null;
  createdAt: string;
};

/** A1 · GET /api/reconciliations (DEC-001: canWrite = ROLE-005 and the day is 未締め). */
export type ReconciliationView = {
  day: BusinessDay;
  reconciliation: ReconciliationSheet | null;
  /** BR-002: stored lines differ from the source data now (always false on a 締め済み day). */
  stale: boolean;
  canWrite: boolean;
};

/** A4 lists at most this many business days, newest first (list_business_days p_limit, 0020). */
export const BUSINESS_DAY_LIST_MAX_ROWS = 90;

/** A4 · one row of GET /api/business-days (newest day first). */
export type BusinessDayRow = BusinessDay & {
  reconciliation: { version: number; diffCount: number; checkedBy: string | null } | null;
  /** BR-003 for a 未締め day; always empty on a 締め済み day. */
  blockers: LockBlocker[];
};

/** A2 answer: the new 暫定 version. */
export type ReconciliationBuilt = { id: string; businessDate: string; version: number; status: string; diffCount: number; createdAt: string };

/** A3 answer: the confirmed sheet. */
export type ReconciliationConfirmed = { id: string; businessDate: string; version: number; checkedAt: string; note: string | null };

/** A5 answer: the locked day. */
export type BusinessDayLocked = { date: string; status: BusinessDayStatus; lockedAt: string };
