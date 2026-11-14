import { Badge } from "@/components/ui/badge";
import type { RoleCode } from "@/lib/auth/role-menu";
import type { RoleStatus } from "@/lib/validation/account-schemas";

/** "ROLE-003 付与" / "ROLE-003 停止" (SCR-AccountList E05); the status is text, not color only. */
export function RoleStatusTag({ code, status }: { code: RoleCode; status: RoleStatus }) {
  return (
    <Badge variant={status === "付与" ? "secondary" : "outline"} className={status === "停止" ? "text-muted-foreground" : undefined}>
      {code} {status}
    </Badge>
  );
}
