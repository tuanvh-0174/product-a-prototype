import "server-only";

import type { User } from "@supabase/supabase-js";
import type { NextResponse } from "next/server";
import { fail, internalError, type ApiErrorBody } from "@/lib/api/json-response";
import { AuthServiceUnavailableError } from "./auth-service-unavailable";
import { getSessionRoles, type SessionSupabase } from "./get-session-roles";
import { hasAnyRole, type RoleCode } from "./role-menu";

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
 *   - Supabase Auth unreachable           → 503 AUTH_SERVICE_UNAVAILABLE (session unknown, not missing)
 * RLS stays the second layer; this guard is never the only check that matters.
 */
export async function requireRole(allowed: readonly RoleCode[]): Promise<RoleGuard> {
  try {
    const session = await getSessionRoles();
    if (session.status === "anonymous") return { ok: false, response: await fail(401, "UNAUTHENTICATED") };
    if (session.roles.length === 0) {
      return { ok: false, response: await fail(403, "NO_ACTIVE_ROLE") };
    }
    if (!hasAnyRole(session.roles, allowed)) {
      return { ok: false, response: await fail(403, "FORBIDDEN") };
    }
    return { ok: true, session: { user: session.user, roles: session.roles, supabase: session.supabase } };
  } catch (err) {
    if (err instanceof AuthServiceUnavailableError) {
      console.warn("[requireRole]", err.message);
      return { ok: false, response: await fail(503, "AUTH_SERVICE_UNAVAILABLE") };
    }
    return { ok: false, response: await internalError("requireRole", err) };
  }
}
