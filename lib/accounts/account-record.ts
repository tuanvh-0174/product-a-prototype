import { isRoleCode, ROLE_CODES, type RoleCode } from "@/lib/auth/role-menu";
import type { Translate } from "@/lib/i18n/translate";
import type { RoleStatus } from "@/lib/validation/account-schemas";

/** F001 A4/A5 response shapes, shared by the /api/accounts routes and the account screens. */

/** `label` is the role name in the locale of the request (clients show their own catalog's name). */
export type AccountRole = { code: RoleCode; label: string; status: RoleStatus };

export type AccountSummary = {
  id: string;
  displayName: string;
  email: string;
  roles: AccountRole[];
};

export type AccountDetail = AccountSummary & {
  createdAt: string;
  /** A5: caller holds ROLE-007, so the screen shows write controls (FR-405). */
  canEdit: boolean;
  /** BR-004: the caller's own account — role changes are refused (422). */
  isSelf: boolean;
};

/**
 * PostgREST select for a profile with its role rows (user_roles.user_id → profiles.id).
 * No email: that column is closed (0013); add it from loadAccountEmails.
 */
export const ACCOUNT_SELECT = "id, display_name, created_at, user_roles(role_code, status)";

type RoleRow = { role_code: string; status: string };
/** Row returned by ACCOUNT_SELECT (supabase-js is used without generated types). */
export type AccountRow = {
  id: string;
  display_name: string;
  created_at: string;
  user_roles: RoleRow[] | null;
};

/** Maps a profile row to the API shape; roles follow the catalogue order (ROLE-001 → ROLE-009). */
export function toAccountSummary(row: AccountRow, email: string, t: Translate): AccountSummary {
  const roles = (row.user_roles ?? [])
    .filter((role): role is RoleRow & { role_code: RoleCode; status: RoleStatus } =>
      isRoleCode(role.role_code) && (role.status === "付与" || role.status === "停止"),
    )
    .map((role) => ({ code: role.role_code, label: t(`roles.${role.role_code}`), status: role.status }))
    .sort((a, b) => ROLE_CODES.indexOf(a.code) - ROLE_CODES.indexOf(b.code));
  return { id: row.id, displayName: row.display_name, email, roles };
}

/** A5 shape: `canEdit` = caller holds ROLE-007; `isSelf` = row is the caller's own account. */
export function toAccountDetail(
  row: AccountRow,
  email: string,
  caller: { id: string; canEdit: boolean },
  t: Translate,
): AccountDetail {
  return {
    ...toAccountSummary(row, email, t),
    createdAt: row.created_at,
    canEdit: caller.canEdit,
    isSelf: row.id === caller.id,
  };
}
