import "server-only";

import type { SessionSupabase } from "@/lib/auth/get-session-roles";
import { hasAnyRole, type RoleCode } from "@/lib/auth/role-menu";
import { RECONCILIATION_ACCESS } from "./reconciliation-access";
import {
  isLockBlocker,
  type BusinessDay,
  type BusinessDayRow,
  type BusinessDayStatus,
  type LockBlocker,
  type ReconciliationLine,
  type ReconciliationView,
} from "./reconciliation-record";

/**
 * F006 reads (A1 sheet, A4 day list) under the caller's session: business_days and reconciliations
 * are readable by ROLE-005 / 008 / 009 (0007), names come from profiles.display_name (no whole-row
 * embed, 0013). Staleness and blockers are never computed here: they come from
 * reconciliation_blockers (migration 0017), which compares the stored lines with
 * reconciliation_lines — the one formula (BR-002). Database errors are returned, not thrown.
 */

type Lookup<T> = { ok: true; value: T } | { ok: false; error: unknown };

const DAY_COLUMNS = "date, status, locked_at, locker:profiles!business_days_locked_by_fkey(display_name)";
const SHEET_COLUMNS =
  "id, business_date, version, status, diff_count, lines, checked_at, note, created_at, " +
  "checker:profiles!reconciliations_checked_by_fkey(display_name), creator:profiles!reconciliations_created_by_fkey(display_name)";
const SUMMARY_COLUMNS = "business_date, version, diff_count, checker:profiles!reconciliations_checked_by_fkey(display_name)";

type Name = { display_name: string } | null;
type RawDay = { date: string; status: BusinessDayStatus; locked_at: string | null; locker: Name };
type RawSheet = {
  id: string;
  business_date: string;
  version: number;
  status: string;
  diff_count: number;
  lines: ReconciliationLine[];
  checked_at: string | null;
  note: string | null;
  created_at: string;
  checker: Name;
  creator: Name;
};
type RawSummary = { business_date: string; version: number; diff_count: number; checker: Name };

function toDay(row: RawDay): BusinessDay {
  return { date: row.date, status: row.status, lockedBy: row.locker?.display_name ?? null, lockedAt: row.locked_at };
}

/** BR-003 blockers of a day's latest sheet (reconciliation_blockers). */
async function loadBlockers(supabase: SessionSupabase, date: string): Promise<Lookup<LockBlocker[]>> {
  const { data, error } = await supabase.rpc("reconciliation_blockers", { p_date: date });
  if (error) return { ok: false, error };
  return { ok: true, value: ((data ?? []) as string[]).filter(isLockBlocker) };
}

/**
 * The requested date, else the current business date (latest 未締め, B1), else the latest day (every
 * day locked). Shared by A1 and the daily report (F007 A1 default date).
 */
export async function resolveViewDate(supabase: SessionSupabase, requested?: string): Promise<Lookup<string | null>> {
  if (requested) return { ok: true, value: requested };
  const current = await supabase.rpc("current_business_date");
  if (current.error) return { ok: false, error: current.error };
  if (typeof current.data === "string") return { ok: true, value: current.data };
  const latest = await supabase.from("business_days").select("date").order("date", { ascending: false }).limit(1).maybeSingle();
  if (latest.error) return { ok: false, error: latest.error };
  return { ok: true, value: (latest.data as { date: string } | null)?.date ?? null };
}

/** A1: the day, its latest sheet, the stale flag and DEC-001 canWrite; `value: null` = no such day. */
export async function loadReconciliationView(
  supabase: SessionSupabase,
  requested: string | undefined,
  roles: readonly RoleCode[],
): Promise<Lookup<ReconciliationView | null>> {
  const resolved = await resolveViewDate(supabase, requested);
  if (!resolved.ok) return resolved;
  const date = resolved.value;
  if (!date) return { ok: true, value: null };

  const [day, sheet] = await Promise.all([
    supabase.from("business_days").select(DAY_COLUMNS).eq("date", date).maybeSingle(),
    supabase.from("reconciliations").select(SHEET_COLUMNS).eq("business_date", date).order("version", { ascending: false }).limit(1).maybeSingle(),
  ]);
  if (day.error) return { ok: false, error: day.error };
  if (sheet.error) return { ok: false, error: sheet.error };
  if (!day.data) return { ok: true, value: null };

  const dayRow = toDay(day.data as unknown as RawDay);
  const raw = sheet.data as unknown as RawSheet | null;
  const open = dayRow.status === "未締め";
  let stale = false;
  if (open && raw) {
    const blockers = await loadBlockers(supabase, date);
    if (!blockers.ok) return blockers;
    stale = blockers.value.includes("RECONCILIATION_STALE");
  }

  return {
    ok: true,
    value: {
      day: dayRow,
      reconciliation: raw && {
        id: raw.id,
        businessDate: raw.business_date,
        version: raw.version,
        status: raw.status,
        diffCount: raw.diff_count,
        lines: raw.lines,
        checkedBy: raw.checker?.display_name ?? null,
        checkedAt: raw.checked_at,
        note: raw.note,
        createdBy: raw.creator?.display_name ?? null,
        createdAt: raw.created_at,
      },
      stale,
      canWrite: open && hasAnyRole(roles, RECONCILIATION_ACCESS.write),
    },
  };
}

/** A4: every business day (newest first) with its latest sheet summary and, when 未締め, its blockers. */
export async function listBusinessDays(supabase: SessionSupabase): Promise<Lookup<BusinessDayRow[]>> {
  const [days, sheets] = await Promise.all([
    supabase.from("business_days").select(DAY_COLUMNS).order("date", { ascending: false }),
    supabase.from("reconciliations").select(SUMMARY_COLUMNS).order("business_date").order("version", { ascending: false }),
  ]);
  if (days.error) return { ok: false, error: days.error };
  if (sheets.error) return { ok: false, error: sheets.error };

  const latest = new Map<string, RawSummary>();
  for (const row of sheets.data as unknown as RawSummary[]) {
    if (!latest.has(row.business_date)) latest.set(row.business_date, row);
  }

  const rows = (days.data as unknown as RawDay[]).map(toDay);
  const blockers = await Promise.all(rows.map((row) => (row.status === "未締め" ? loadBlockers(supabase, row.date) : null)));
  const failed = blockers.find((result) => result && !result.ok);
  if (failed && !failed.ok) return failed;

  return {
    ok: true,
    value: rows.map((row, index) => {
      const sheet = latest.get(row.date);
      const result = blockers[index];
      return {
        ...row,
        reconciliation: sheet ? { version: sheet.version, diffCount: sheet.diff_count, checkedBy: sheet.checker?.display_name ?? null } : null,
        blockers: result && result.ok ? result.value : [],
      };
    }),
  };
}
