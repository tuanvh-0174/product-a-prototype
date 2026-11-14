import "server-only";

import type { User } from "@supabase/supabase-js";
import type { NextResponse } from "next/server";
import { fail, internalError, unauthenticated, type ApiErrorBody } from "@/lib/api/json-response";
import { APP_ERROR_CODES } from "@/lib/api/map-db-error";
import { getSessionRoles, type SessionSupabase } from "./get-session-roles";
import { hasAnyRole, type RoleCode } from "./role-menu";

export const NO_ACTIVE_ROLE_CODE = "NO_ACTIVE_ROLE";
export const NO_ACTIVE_ROLE_MESSAGE = "Tài khoản chưa có vai trò hiệu lực";

export type AuthorizedSession = {
  user: User;
  /** Effective (付与) roles of the caller. */
  roles: RoleCode[];
  /** Client bound to the caller's session: every query runs under RLS. */
  supabase: SessionSupabase;
};

export type RoleGuard =
  | { ok: true; session: AuthorizedSession }
  | { ok: false; response: NextResponse<ApiErrorBody> };

/**
 * A0 layer 2 (permissions.md §4): every route handler calls this before any data query.
 *   - no valid session                    → 401 UNAUTHENTICATED
 *   - signed in but no 付与 role at all   → 403 NO_ACTIVE_ROLE (FR-303: the UI signs out)
 *   - no effective role in `allowed`      → 403 FORBIDDEN
 * RLS stays the second layer; this guard is never the only check that matters.
 */
export async function requireRole(allowed: readonly RoleCode[]): Promise<RoleGuard> {
  try {
    const session = await getSessionRoles();
    if (session.status === "anonymous") return { ok: false, response: unauthenticated() };
    if (session.roles.length === 0) {
      return { ok: false, response: fail(403, NO_ACTIVE_ROLE_CODE, NO_ACTIVE_ROLE_MESSAGE) };
    }
    if (!hasAnyRole(session.roles, allowed)) {
      return { ok: false, response: fail(403, "FORBIDDEN", APP_ERROR_CODES.FORBIDDEN.message) };
    }
    return { ok: true, session: { user: session.user, roles: session.roles, supabase: session.supabase } };
  } catch (err) {
    return { ok: false, response: internalError("requireRole", err) };
  }
}
