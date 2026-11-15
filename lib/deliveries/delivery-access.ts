import type { RoleCode } from "@/lib/auth/role-menu";

/**
 * F005 role sets (permissions.md §3, technical-spec A0 / FR-601), shared by the /api/deliveries*
 * routes (requireRole) and the delivery pages (display only). start_delivery and
 * record_delivery_piece re-check the write role with has_role() (migration 0016).
 */
export const DELIVERY_ACCESS = {
  /** A1 list, A2 detail (ROLE-009 read-only). */
  read: ["ROLE-003", "ROLE-004", "ROLE-005", "ROLE-009"],
  /** A3 start, A4 record a piece, A5 confirm completion. */
  write: ["ROLE-004"],
} as const satisfies Record<string, readonly RoleCode[]>;
