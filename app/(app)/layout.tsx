import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppNav } from "@/components/app-nav";
import { LogoutButton } from "@/components/logout-button";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { loadMeStateSafe } from "@/lib/auth/load-me";
import { NO_ACTIVE_ROLE_MESSAGE } from "@/lib/auth/require-role";

/**
 * Shell of every signed-in page. Runs the A3 (`/api/me`) logic server-side on each request:
 *   - no session (proxy.ts normally redirects first) → /login
 *   - no 付与 role left (FR-303, e.g. suspended mid-session) → message + sign-out, no page content.
 *     It cannot redirect to /login itself: proxy.ts sends signed-in users back to /.
 *   - otherwise the header (name, roles, Mock badge, logout) and the page.
 */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const state = await loadMeStateSafe();
  if (state.status === "error") {
    return <ShellMessage title="Không tải được trang" text="Có lỗi xảy ra, hãy thử lại" action={<RetryLink />} />;
  }
  if (state.status === "anonymous") redirect("/login");
  if (state.status === "no-active-role") {
    return (
      <ShellMessage
        title={NO_ACTIVE_ROLE_MESSAGE}
        text="Hãy đăng xuất và liên hệ quản trị hệ thống nếu cần quyền truy cập."
        action={<LogoutButton />}
      />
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

function RetryLink() {
  return (
    <Link href="/" className={buttonVariants({ variant: "outline" })}>
      Thử lại
    </Link>
  );
}
