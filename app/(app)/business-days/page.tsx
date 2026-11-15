import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { BusinessDayList } from "@/components/business-days/business-day-list";
import { loadPageRoles } from "@/lib/auth/load-me";
import { hasAnyRole } from "@/lib/auth/role-menu";
import { getT, pageMetadata } from "@/lib/i18n/server";
import { RECONCILIATION_ACCESS } from "@/lib/reconciliation/reconciliation-access";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("reconciliation.days.title");

/**
 * SCR-business-day-lock (/business-days): ROLE-005 locks, ROLE-008 / ROLE-009 read (FR-101). The
 * lock button is display only; lock_business_day re-checks the role and every condition.
 */
export default async function BusinessDaysPage() {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, RECONCILIATION_ACCESS.read)) return <AccessDenied />;
  const t = await getT();

  return (
    <section aria-labelledby="business-days-title" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 id="business-days-title" className="text-lg font-semibold">
          {t("reconciliation.days.title")}
        </h1>
        <p className="text-sm text-muted-foreground">{t("reconciliation.days.oneWay")}</p>
      </div>
      <BusinessDayList canLock={hasAnyRole(roles, RECONCILIATION_ACCESS.write)} />
    </section>
  );
}
