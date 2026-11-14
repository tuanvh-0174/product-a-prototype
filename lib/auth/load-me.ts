import "server-only";

import { unstable_rethrow } from "next/navigation";
import { cache } from "react";
import { getT } from "@/lib/i18n/server";
import type { AuthorizedSession } from "./require-role";
import { getSessionRoles } from "./get-session-roles";
import { menuForRoles, NOTIFICATION_BADGE_MOCK, type MenuHref, type RoleCode } from "./role-menu";

/** F001 A3 response body (`GET /api/me`). */
export type Me = {
  id: string;
  displayName: string;
  email: string;
  /** Role and menu labels are in the locale of the request. */
  roles: { code: RoleCode; label: string }[];
  menu: { href: MenuHref; label: string }[];
  /** FR-302: fixed number, shown with a Mock label. */
  notificationBadge: number;
};

/**
 * Builds the A3 payload for an authorized session: profile + effective roles +
 * menu (DEC-001). Shared by `GET /api/me` and the app layout so both show the same thing.
 * Throws when the profile cannot be read; callers map that to a 500 / error page.
 */
export async function buildMe(session: AuthorizedSession): Promise<Me> {
  const { data, error } = await session.supabase
    .from("profiles")
    .select("id, display_name")
    .eq("id", session.user.id)
    .single();
  if (error) throw new Error(`profile lookup failed: ${error.code} ${error.message}`);
  const t = await getT();

  return {
    id: data.id,
    displayName: data.display_name,
    // profiles.email is closed (0013); the login email is the same value (B17).
    email: session.user.email ?? "",
    roles: session.roles.map((code) => ({ code, label: t(`roles.${code}`) })),
    menu: menuForRoles(session.roles).map((item) => ({ href: item.href, label: t(item.labelKey) })),
    notificationBadge: NOTIFICATION_BADGE_MOCK,
  };
}

export type MeState =
  | { status: "anonymous" }
  | { status: "no-active-role" }
  | { status: "ok"; me: Me; session: AuthorizedSession };

/**
 * Server Components entry point (layout, home, page guards): one lookup per render.
 * Mirrors requireRole's order: no session → anonymous; no 付与 role → no-active-role.
 */
export const loadMeState = cache(async (): Promise<MeState> => {
  const session = await getSessionRoles();
  if (session.status === "anonymous") return { status: "anonymous" };
  if (session.roles.length === 0) return { status: "no-active-role" };
  const authorized: AuthorizedSession = {
    user: session.user,
    roles: session.roles,
    supabase: session.supabase,
  };
  return { status: "ok", me: await buildMe(authorized), session: authorized };
});

export type SafeMeState = MeState | { status: "error" };

/**
 * loadMeState for Server Components that must not crash on a database failure: the app
 * layout shows an error message instead. Next's own control-flow errors (dynamic
 * rendering bail-out at build time, redirect, notFound) are re-thrown, never swallowed.
 */
export async function loadMeStateSafe(): Promise<SafeMeState> {
  try {
    return await loadMeState();
  } catch (err) {
    unstable_rethrow(err);
    console.error("[app] could not load the signed-in user", err);
    return { status: "error" };
  }
}

/**
 * Effective roles for a page's own role guard (display layer; the APIs check again).
 * null when the app layout renders instead of the page: no session, no 付与 role, or a
 * failed lookup (the layout shows its message for each of those).
 */
export async function loadPageRoles(): Promise<RoleCode[] | null> {
  const state = await loadMeStateSafe();
  return state.status === "ok" ? state.session.roles : null;
}
