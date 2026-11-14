import { z } from "zod";
import { ROLE_CODES } from "@/lib/auth/role-menu";

/** F001 account / role payloads. Shared by the account screens and the /api/accounts routes. */

const EMAIL_MAX = 254;
const DISPLAY_NAME_MAX = 100;
/** A8: "≥ 8 ký tự" (same as the demo seed); 72 = bcrypt input limit of Supabase Auth. */
export const PASSWORD_MIN = 8;
const PASSWORD_MAX = 72;
const SEARCH_MAX = 100;

export const ROLE_STATUSES = ["付与", "停止"] as const;
export type RoleStatus = (typeof ROLE_STATUSES)[number];

export const UNKNOWN_ROLE_MESSAGE = "Vai trò này không dùng trong hệ thống";

const displayName = z
  .string({ error: "Hãy nhập tên hiển thị" })
  .trim()
  .min(1, "Hãy nhập tên hiển thị")
  .max(DISPLAY_NAME_MAX, `Tên hiển thị tối đa ${DISPLAY_NAME_MAX} ký tự`);

/** A8 · POST /api/accounts. Email is lower-cased (Supabase Auth stores it that way). */
export const createAccountSchema = z.object({
  email: z
    .string({ error: "Email không hợp lệ" })
    .trim()
    .toLowerCase()
    .max(EMAIL_MAX, "Email quá dài")
    .pipe(z.email("Email không hợp lệ")),
  displayName,
  password: z
    .string({ error: `Mật khẩu cần tối thiểu ${PASSWORD_MIN} ký tự` })
    .min(PASSWORD_MIN, `Mật khẩu cần tối thiểu ${PASSWORD_MIN} ký tự`)
    .max(PASSWORD_MAX, `Mật khẩu tối đa ${PASSWORD_MAX} ký tự`),
});
export type CreateAccountInput = z.infer<typeof createAccountSchema>;

/** A9 · PATCH /api/accounts/{id}: only the display name is editable (email is not). */
export const updateAccountSchema = z.object({ displayName });
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;

/** A6 · POST /api/accounts/{id}/roles. ROLE-006 / ROLE-010 / anything else → 422 (FR-002). */
export const grantRoleSchema = z.object({
  roleCode: z.enum(ROLE_CODES, { error: UNKNOWN_ROLE_MESSAGE }),
});
export type GrantRoleInput = z.infer<typeof grantRoleSchema>;

/** A7 · PATCH /api/accounts/{id}/roles/{roleCode}: 停止 = suspend, 付与 = reactivate (SM-001). */
export const roleStatusSchema = z.object({
  status: z.enum(ROLE_STATUSES, { error: "Trạng thái vai trò không hợp lệ" }),
});
export type RoleStatusInput = z.infer<typeof roleStatusSchema>;

/** A4 · GET /api/accounts?q=&role= (readQueryParams drops empty parameters). */
export const accountListQuerySchema = z.object({
  q: z.string().trim().max(SEARCH_MAX, "Từ khoá tìm kiếm quá dài").optional(),
  role: z.enum(ROLE_CODES, { error: UNKNOWN_ROLE_MESSAGE }).optional(),
});

/** Path `{id}` of the account routes: a malformed id can only be "not found". */
export const accountIdSchema = z.uuid();
