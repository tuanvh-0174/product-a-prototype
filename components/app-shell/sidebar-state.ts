/**
 * Cookie written by the shadcn SidebarProvider on every toggle (7 days). The one definition: the
 * vendored components/ui/sidebar.tsx and the server layout both import it from here (plain module,
 * no "use client", so the server reads the real value).
 */
export const SIDEBAR_COOKIE_NAME = "sidebar_state";

/** Anything but the exact value "false" (missing, junk) leaves the sidebar expanded. */
export function isSidebarOpen(cookieValue: string | undefined): boolean {
  return cookieValue !== "false";
}
