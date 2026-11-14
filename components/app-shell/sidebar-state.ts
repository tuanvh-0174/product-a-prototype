/** Cookie written by the shadcn SidebarProvider on every toggle (7 days). */
export const SIDEBAR_COOKIE_NAME = "sidebar_state";

/** Anything but the exact value "false" (missing, junk) leaves the sidebar expanded. */
export function isSidebarOpen(cookieValue: string | undefined): boolean {
  return cookieValue !== "false";
}
