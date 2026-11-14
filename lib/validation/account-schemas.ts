import { z } from "zod";
import { ROLE_CODES } from "@/lib/auth/role-menu";
import { msg } from "@/lib/i18n/zod-issue-message";

/** F001 account / role payloads. Shared by the account screens and the /api/accounts routes. Messages are catalog keys. */

const EMAIL_MAX = 254;
const DISPLAY_NAME_MAX = 100;
/** A8: at least 8 characters (same as the demo seed); 72 = bcrypt input limit of Supabase Auth. */
export const PASSWORD_MIN = 8;
const PASSWORD_MAX = 72;
const SEARCH_MAX = 100;

export const ROLE_STATUSES = ["付与", "停止"] as const;
export type RoleStatus = (typeof ROLE_STATUSES)[number];

const UNKNOWN_ROLE_MESSAGE = msg("validation.roleUnknown");

const displayName = z
  .string({ error: msg("validation.displayNameRequired") })
  .trim()
  .min(1, msg("validation.displayNameRequired"))
  .max(DISPLAY_NAME_MAX, msg("validation.displayNameTooLong", { max: DISPLAY_NAME_MAX }));

/** A8 · POST /api/accounts. Email is lower-cased (Supabase Auth stores it that way). */
export const createAccountSchema = z.object({
  email: z
    .string({ error: msg("validation.emailInvalid") })
    .trim()
    .toLowerCase()
    .max(EMAIL_MAX, msg("validation.emailTooLong"))
    .pipe(z.email(msg("validation.emailInvalid"))),
  displayName,
  password: z
    .string({ error: msg("validation.passwordMin", { min: PASSWORD_MIN }) })
    .min(PASSWORD_MIN, msg("validation.passwordMin", { min: PASSWORD_MIN }))
    .max(PASSWORD_MAX, msg("validation.passwordMax", { max: PASSWORD_MAX })),
});
export type CreateAccountInput = z.infer<typeof createAccountSchema>;

/** A9 · PATCH /api/accounts/{id}: only the display name is editable (email is not). */
export const updateAccountSchema = z.object({ displayName });

/** A6 · POST /api/accounts/{id}/roles. ROLE-006 / ROLE-010 / anything else → 422 (FR-002). */
export const grantRoleSchema = z.object({
  roleCode: z.enum(ROLE_CODES, { error: UNKNOWN_ROLE_MESSAGE }),
});

/** A7 · PATCH /api/accounts/{id}/roles/{roleCode}: 停止 = suspend, 付与 = reactivate (SM-001). */
export const roleStatusSchema = z.object({
  status: z.enum(ROLE_STATUSES, { error: msg("validation.roleStatusInvalid") }),
});

/** A4 · GET /api/accounts?q=&role= (readQueryParams drops empty parameters). */
export const accountListQuerySchema = z.object({
  q: z.string().trim().max(SEARCH_MAX, msg("validation.searchTooLong")).optional(),
  role: z.enum(ROLE_CODES, { error: UNKNOWN_ROLE_MESSAGE }).optional(),
});

/**
 * Path `{id}` of the account routes: a malformed id can only be "not found". Lower-cased so it
 * compares equal to the session user id (BR-004 self check) however the caller wrote it.
 */
export const accountIdSchema = z.uuid().transform((value) => value.toLowerCase());
