import type { RoleCode } from "@/lib/auth/role-menu";

/**
 * F007 role set (technical-spec A0, D001 / B30): ROLE-005, ROLE-008 and ROLE-009 read the daily
 * report; ROLE-003 / ROLE-004 do not. daily_report (migration 0018) re-checks the same set with
 * has_role().
 */
export const REPORT_ACCESS = {
  read: ["ROLE-005", "ROLE-008", "ROLE-009"],
} as const satisfies Record<string, readonly RoleCode[]>;
