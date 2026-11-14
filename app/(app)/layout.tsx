import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { AppSidebar } from "@/components/app-shell/app-sidebar";
import { AppTopbar } from "@/components/app-shell/app-topbar";
import { isSidebarOpen, SIDEBAR_COOKIE_NAME } from "@/components/app-shell/sidebar-state";
import { LogoutButton } from "@/components/logout-button";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { loadMeStateSafe } from "@/lib/auth/load-me";
import { getT } from "@/lib/i18n/server";

/**
 * Shell of every signed-in page. Runs the A3 (`/api/me`) logic server-side on each request:
 *   - no session (proxy.ts normally redirects first) → /login
 *   - no 付与 role left (FR-303, e.g. suspended mid-session) → message + sign-out, no page content.
 *     It cannot redirect to /login itself: proxy.ts sends signed-in users back to /.
 *   - otherwise the shell (sidebar from the role menu, top bar with the user menu) around the page.
 * Error and no-role states render without the shell: there is no menu to show.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const state = await loadMeStateSafe();
  const t = await getT();
  if (state.status === "error") {
    return (
      <ShellMessage
        title={t("auth.loadErrorTitle")}
        text={t("apiErrors.INTERNAL_ERROR")}
        action={
          <Link href="/" className={buttonVariants({ variant: "outline" })}>
            {t("common.retry")}
          </Link>
        }
      />
    );
  }
  if (state.status === "anonymous") redirect("/login");
  if (state.status === "no-active-role") {
    return (
      <ShellMessage title={t("apiErrors.NO_ACTIVE_ROLE")} text={t("auth.noRoleHint")} action={<LogoutButton />} />
    );
  }

  // The cookie is an untrusted UI hint: only the exact value "false" collapses the sidebar.
  const defaultOpen = isSidebarOpen((await cookies()).get(SIDEBAR_COOKIE_NAME)?.value);

  return (
    <TooltipProvider>
      <a
        href="#content"
        className="sr-only rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50"
      >
        {t("shell.skipToContent")}
      </a>
      <SidebarProvider defaultOpen={defaultOpen} style={{ "--sidebar-width": "15rem" } as CSSProperties}>
        <AppSidebar menu={state.me.menu} />
        <div className="flex min-w-0 flex-1 flex-col">
          <AppTopbar me={state.me} />
          <main id="content" tabIndex={-1} className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-4 p-4 outline-none md:p-6 lg:p-8">
            {children}
          </main>
        </div>
      </SidebarProvider>
    </TooltipProvider>
  );
}

function ShellMessage({ title, text, action }: { title: string; text: string; action: ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>
            <h1 className="text-lg">{title}</h1>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-start gap-4">
          <p role="alert" className="text-sm text-muted-foreground">
            {text}
          </p>
          {action}
        </CardContent>
      </Card>
    </main>
  );
}
