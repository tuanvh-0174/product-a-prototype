import type { RoleCode } from "@/lib/auth/role-menu";

/**
 * CAP-03 mock screens and A6 (technical-spec A0, B28): ROLE-005 only — the `/mock` entry of
 * ROLE_MENU. Mock pages and A6 never touch the database (BR-006).
 */
export const MOCK_ACCESS = {
  read: ["ROLE-005"],
} as const satisfies Record<string, readonly RoleCode[]>;
