import { SidebarToggleButton } from "@/components/app-shell/sidebar-toggle-button";
import { ThemeToggle } from "@/components/app-shell/theme-toggle";
import { TopbarBreadcrumb } from "@/components/app-shell/topbar-breadcrumb";
import { UserMenu } from "@/components/app-shell/user-menu";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { NotificationBadgeMock } from "@/components/notification-badge-mock";
import { Badge } from "@/components/ui/badge";
import type { Me } from "@/lib/auth/load-me";
import { getT } from "@/lib/i18n/server";

/** Sticky top bar of every signed-in page: sidebar toggle, breadcrumb, then the global controls. */
export async function AppTopbar({ me }: { me: Me }) {
  const t = await getT();
  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 px-3 backdrop-blur md:px-4">
      <SidebarToggleButton />
      <TopbarBreadcrumb menu={me.menu} />
      <Badge variant="secondary" className="hidden md:inline-flex">
        {t("shell.environment")}
      </Badge>
      <LocaleSwitcher compact />
      <ThemeToggle />
      <NotificationBadgeMock count={me.notificationBadge} />
      <UserMenu displayName={me.displayName} roles={me.roles} />
    </header>
  );
}
