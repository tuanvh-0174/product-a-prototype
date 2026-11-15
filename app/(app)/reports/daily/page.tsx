import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { DailyReportView } from "@/components/daily-report/daily-report-view";
import { loadPageRoles } from "@/lib/auth/load-me";
import { hasAnyRole } from "@/lib/auth/role-menu";
import { getT, pageMetadata } from "@/lib/i18n/server";
import { REPORT_ACCESS } from "@/lib/reports/report-access";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("reports.title");

/** SCR-daily-report (/reports/daily): ROLE-005, ROLE-008, ROLE-009, read-only (FR-101, FR-601). */
export default async function DailyReportPage() {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, REPORT_ACCESS.read)) return <AccessDenied />;
  const t = await getT();

  return (
    <section aria-labelledby="report-title" className="flex flex-col gap-4">
      <h1 id="report-title" className="text-lg font-semibold">
        {t("reports.title")}
      </h1>
      <DailyReportView />
    </section>
  );
}
