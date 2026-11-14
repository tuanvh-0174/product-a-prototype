"use client";

import { Button } from "@/components/ui/button";
import { useLogout } from "@/components/use-logout";
import { useT } from "@/lib/i18n/i18n-provider";

/** Sign-out button for screens without the shell (the no-role message); signed-in pages use the avatar menu. */
export function LogoutButton() {
  const t = useT();
  const { pending, logout } = useLogout();

  return (
    <Button variant="outline" onClick={logout} disabled={pending} aria-busy={pending}>
      {pending ? t("auth.loggingOut") : t("auth.logout")}
    </Button>
  );
}
