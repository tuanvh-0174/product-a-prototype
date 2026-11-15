import type { RoleCode } from "@/lib/auth/role-menu";

/**
 * F003 role sets (permissions.md §3, technical-spec A0 / D004), shared by the /api/lots*
 * routes (requireRole) and the lot pages (DEC-001 / DEC-002, display only).
 * The RPCs re-check the write roles with has_role() (migration 0014).
 */
export const LOT_ACCESS = {
  /** A1-A3: lot masters, list, detail (ROLE-009 read-only). */
  read: ["ROLE-001", "ROLE-002", "ROLE-003", "ROLE-004", "ROLE-005", "ROLE-009"],
  /** A4 create_lot (FR-602, DEC-002). */
  intake: ["ROLE-001"],
  /** A5 record_appraisal (FR-602, DEC-001). */
  appraise: ["ROLE-002"],
} as const satisfies Record<string, readonly RoleCode[]>;
