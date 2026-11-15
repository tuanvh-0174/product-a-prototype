import "server-only";

import type { User } from "@supabase/supabase-js";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server-client";
import { AuthServiceUnavailableError, isAuthServiceUnavailable } from "./auth-service-unavailable";
import { isRoleCode, type RoleCode } from "./role-menu";

export type SessionSupabase = Awaited<ReturnType<typeof createSupabaseServerClient>>;

export type SessionRoles =
  | { status: "anonymous" }
  | { status: "signed-in"; user: User; roles: RoleCode[]; supabase: SessionSupabase };

/** BR-001: a role counts only while its user_roles.status is 付与. */
const ACTIVE_ROLE_STATUS = "付与";

/**
 * Who is calling and which roles are effective right now (A0, BR-001).
 * Roles are read from `user_roles` on every request, never from the JWT, so a
 * suspension (停止) takes effect on the user's very next request (permissions.md §5).
 * The user comes from auth.getUser(), which revalidates the token with Supabase Auth.
 * A missing or rejected session counts as anonymous (fails closed). Supabase Auth being
 * unreachable throws AuthServiceUnavailableError (requireRole → 503, the app layout → its error
 * message), so a flapping Auth never looks like a sign-out. A failed role lookup throws.
 * `cache` shares one lookup between the layout and the page of a single render.
 */
export const getSessionRoles = cache(async (): Promise<SessionRoles> => {
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase.auth.getUser();
  if (error && isAuthServiceUnavailable(error)) throw new AuthServiceUnavailableError(error);
  if (error && error.name !== "AuthSessionMissingError") {
    console.warn("[auth] session check failed:", error.name, error.status ?? "");
  }
  const user = data.user;
  if (!user) return { status: "anonymous" };

  // RLS: every user reads its own user_roles rows (0007).
  const { data: rows, error: rolesError } = await supabase
    .from("user_roles")
    .select("role_code")
    .eq("user_id", user.id)
    .eq("status", ACTIVE_ROLE_STATUS);
  if (rolesError) {
    throw new Error(`user_roles lookup failed: ${rolesError.code} ${rolesError.message}`);
  }

  const roles = rows.map((row) => String(row.role_code)).filter(isRoleCode);
  return { status: "signed-in", user, roles, supabase };
});
