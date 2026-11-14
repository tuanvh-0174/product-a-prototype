/**
 * Role catalogue, API access sets and the home menu (permissions.md §2-§3, F001 §4.6).
 * Pure constants shared by route handlers (requireRole) and pages (read-only rendering).
 * The menu is only the display layer: every API still checks roles itself.
 */

/** The 8 grantable roles (FR-002, B8). ROLE-006 / ROLE-010 are never valid. */
export const ROLE_CODES = [
  "ROLE-001",
  "ROLE-002",
  "ROLE-003",
  "ROLE-004",
  "ROLE-005",
  "ROLE-007",
  "ROLE-008",
  "ROLE-009",
] as const;

export type RoleCode = (typeof ROLE_CODES)[number];

export const ROLE_LABELS: Record<RoleCode, string> = {
  "ROLE-001": "受付担当",
  "ROLE-002": "評価担当",
  "ROLE-003": "取引担当",
  "ROLE-004": "引渡し担当",
  "ROLE-005": "照合事務局",
  "ROLE-007": "システム管理者",
  "ROLE-008": "市場管理者",
  "ROLE-009": "内部監査",
};

export function isRoleCode(value: string): value is RoleCode {
  return (ROLE_CODES as readonly string[]).includes(value);
}

export function hasAnyRole(roles: readonly RoleCode[], allowed: readonly RoleCode[]): boolean {
  return roles.some((role) => allowed.includes(role));
}

/** permissions.md §3 rows for F001 / F002 (R = read, W = write). */
export const ACCESS = {
  /** F001 A4/A5 (BR-002). */
  accountsRead: ["ROLE-007", "ROLE-009"],
  /** F001 A6-A9 (BR-002). */
  accountsWrite: ["ROLE-007"],
  /** F002 A1/A2. */
  participantsRead: ["ROLE-003", "ROLE-004", "ROLE-005", "ROLE-009"],
  /** F002 A3-A5 (FR-601). */
  participantsWrite: ["ROLE-005"],
  /** F002 A6. */
  participantsExpiring: ["ROLE-003", "ROLE-005", "ROLE-009"],
  /** F002 DEC-001 / FR-602: who may see `contact`. */
  participantContact: ["ROLE-005", "ROLE-009"],
} as const satisfies Record<string, readonly RoleCode[]>;

export type MenuHref =
  | "/participants"
  | "/participants/expiring"
  | "/lots"
  | "/trades"
  | "/deliveries"
  | "/reconciliation"
  | "/business-days"
  | "/reports/daily"
  | "/mock"
  | "/accounts";

export type MenuItem = { href: MenuHref; label: string };

/** Menu items in display order; labels follow SCR-Home §7. */
const MENU_ITEMS: readonly MenuItem[] = [
  { href: "/participants", label: "Người tham gia" },
  { href: "/participants/expiring", label: "Cảnh báo hết hạn tư cách" },
  { href: "/lots", label: "Danh sách lô" },
  { href: "/trades", label: "Giao dịch" },
  { href: "/deliveries", label: "Theo dõi giao hàng" },
  { href: "/reconciliation", label: "Đối soát" },
  { href: "/business-days", label: "Khoá ngày" },
  { href: "/reports/daily", label: "Báo cáo ngày" },
  { href: "/mock", label: "Màn hình Mock" },
  { href: "/accounts", label: "Tài khoản" },
];

/** ROLE_MENU (F001 §4.6): routes each role may READ. `/mock` stands for `/mock/*`. */
export const ROLE_MENU: Record<RoleCode, readonly MenuHref[]> = {
  "ROLE-001": ["/lots"],
  "ROLE-002": ["/lots"],
  "ROLE-003": ["/lots", "/trades", "/deliveries", "/participants", "/participants/expiring"],
  "ROLE-004": ["/lots", "/deliveries", "/participants"],
  "ROLE-005": [
    "/participants",
    "/participants/expiring",
    "/lots",
    "/trades",
    "/deliveries",
    "/reconciliation",
    "/business-days",
    "/reports/daily",
    "/mock",
  ],
  "ROLE-007": ["/accounts"],
  "ROLE-008": ["/reconciliation", "/business-days", "/reports/daily"],
  "ROLE-009": [
    "/participants",
    "/participants/expiring",
    "/lots",
    "/trades",
    "/deliveries",
    "/reconciliation",
    "/business-days",
    "/reports/daily",
    "/accounts",
  ],
};

/** DEC-001: union of the menus of every effective role, without duplicates, in display order. */
export function menuForRoles(roles: readonly RoleCode[]): MenuItem[] {
  const allowed = new Set(roles.flatMap((role) => ROLE_MENU[role]));
  return MENU_ITEMS.filter((item) => allowed.has(item.href));
}

/** FR-302: the home notification badge is a fixed number (Mock). */
export const NOTIFICATION_BADGE_MOCK = 3;
