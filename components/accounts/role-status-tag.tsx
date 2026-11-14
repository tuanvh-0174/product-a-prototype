"use client";

import { Badge } from "@/components/ui/badge";
import type { RoleCode } from "@/lib/auth/role-menu";
import { useT } from "@/lib/i18n/i18n-provider";
import type { RoleStatus } from "@/lib/validation/account-schemas";

/** "ROLE-003 Granted" / "ROLE-003 Suspended" (SCR-AccountList E05); the status is text, not color only. The stored value stays 付与 / 停止. */
export function RoleStatusTag({ code, status }: { code: RoleCode; status: RoleStatus }) {
  const t = useT();
  return (
    <Badge variant={status === "付与" ? "secondary" : "outline"} className={status === "停止" ? "text-muted-foreground" : undefined}>
      {code} {t(`enums.roleStatus.${status}`)}
    </Badge>
  );
}
