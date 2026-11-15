import type { RoleCode } from "@/lib/auth/role-menu";

/**
 * F006 role sets (permissions.md §3, technical-spec A0 / FR-601), shared by the /api/reconciliations*
 * and /api/business-days* routes (requireRole) and the two pages (display only). The write RPCs
 * (build_reconciliation, confirm_reconciliation, lock_business_day) re-check ROLE-005 with has_role()
 * (migration 0017).
 */
export const RECONCILIATION_ACCESS = {
  /** A1 sheet, A4 day list (ROLE-008 / ROLE-009 read-only, D001). */
  read: ["ROLE-005", "ROLE-008", "ROLE-009"],
  /** A2 build, A3 confirm, A5 lock. */
  write: ["ROLE-005"],
} as const satisfies Record<string, readonly RoleCode[]>;
