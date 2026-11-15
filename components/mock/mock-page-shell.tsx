import type { ReactNode } from "react";
import { AccessDenied } from "@/components/access-denied";
import { MockBadge } from "@/components/mock-badge";
import { loadPageRoles } from "@/lib/auth/load-me";
import { hasAnyRole } from "@/lib/auth/role-menu";
import { getT } from "@/lib/i18n/server";
import type { MessageKey } from "@/lib/i18n/types";
import { MOCK_ACCESS } from "@/lib/mock/mock-access";

type Props = { titleKey: MessageKey; action?: ReactNode; children: ReactNode };

/**
 * Frame of every CAP-03 mock page (SCR-mock-screens R1): ROLE-005 only (B28, others see the access
 * notice), the page title with the Mock badge (E01, FR-002) and the "sample data" notice. The body
 * comes from lib/mock only and nothing on these pages writes (BR-006).
 */
export async function MockPageShell({ titleKey, action, children }: Props) {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, MOCK_ACCESS.read)) return <AccessDenied />;
  const t = await getT();

  return (
    <section aria-labelledby="mock-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 id="mock-title" className="text-lg font-semibold">
          {t(titleKey)}
        </h1>
        <MockBadge />
        {action && <div className="ml-auto">{action}</div>}
      </div>
      <p className="text-sm text-muted-foreground">{t("mock.sampleNotice")}</p>
      {children}
    </section>
  );
}
