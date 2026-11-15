import type { RoleCode } from "@/lib/auth/role-menu";

/**
 * F004 role sets (permissions.md §3, technical-spec A0 / BR-006), shared by the /api/trades*
 * routes (requireRole) and the trade pages (display only). close_trade re-checks the write
 * role with has_role() (migration 0015).
 */
export const TRADE_ACCESS = {
  /** A4 trade list (ROLE-005 / ROLE-009 read-only, FR-602). */
  read: ["ROLE-003", "ROLE-005", "ROLE-009"],
  /** A1 form options, A2 相対, A3 せり (FR-601). */
  write: ["ROLE-003"],
} as const satisfies Record<string, readonly RoleCode[]>;
