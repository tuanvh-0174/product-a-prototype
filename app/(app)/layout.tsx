import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppNav } from "@/components/app-nav";
import { LogoutButton } from "@/components/logout-button";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadMeStateSafe } from "@/lib/auth/load-me";
import { getT } from "@/lib/i18n/server";

/**
 * Shell of every signed-in page. Runs the A3 (`/api/me`) logic server-side on each request:
 *   - no session (proxy.ts normally redirects first) → /login
 *   - no 付与 role left (FR-303, e.g. suspended mid-session) → message + sign-out, no page content.
 *     It cannot redirect to /login itself: proxy.ts sends signed-in users back to /.
 *   - otherwise the header (name, roles, Mock badge, logout) and the page.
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

  return (
    <div className="flex flex-1 flex-col">
      <AppNav me={state.me} />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 p-4 md:p-6">{children}</main>
    </div>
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
