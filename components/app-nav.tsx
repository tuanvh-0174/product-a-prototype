import Link from "next/link";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { LogoutButton } from "@/components/logout-button";
import { NotificationBadgeMock } from "@/components/notification-badge-mock";
import { Badge } from "@/components/ui/badge";
import type { Me } from "@/lib/auth/load-me";
import { getT } from "@/lib/i18n/server";

/**
 * Shared header of every signed-in page (SCR-Home R1): brand link back to the home menu,
 * user name, effective roles (code + name; 停止 roles never appear), language switcher,
 * Mock badge, logout.
 */
export async function AppNav({ me }: { me: Me }) {
  const t = await getT();
  return (
    <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 md:px-6">
        <Link href="/" className="text-base font-semibold">
          {t("common.appName")}
        </Link>
        <div className="flex flex-1 flex-wrap items-center gap-2 text-sm">
          <span className="font-medium">{me.displayName}</span>
          <ul aria-label={t("nav.effectiveRoles")} className="flex flex-wrap gap-1">
            {me.roles.map((role) => (
              <li key={role.code}>
                <Badge variant="secondary">
                  {role.code} {role.label}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
        <LocaleSwitcher />
        <NotificationBadgeMock count={me.notificationBadge} />
        <LogoutButton />
      </div>
    </header>
  );
}
