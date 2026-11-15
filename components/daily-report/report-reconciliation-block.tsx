"use client";

import { ReportStatList } from "@/components/daily-report/report-stat-list";
import { LotSectionCard } from "@/components/lots/lot-section-card";
import { formatDateTime, formatNumber } from "@/lib/i18n/format";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import type { DailyReport } from "@/lib/reports/daily-report-record";

/**
 * SCR-daily-report R6 (E11, E12, FR-205): day status, who locked it and when, and the latest
 * reconciliation (version, differences, checker) — or "not built yet" (DEC-001).
 */
export function ReportReconciliationBlock({ day, reconciliation }: Pick<DailyReport, "day" | "reconciliation">) {
  const t = useT();
  const locale = useLocale();

  return (
    <LotSectionCard title={t("reports.reconciliationTitle")}>
      <div className="flex flex-col gap-4">
        <ReportStatList
          items={[
            { label: t("reports.dayStatus"), value: t(`enums.dayStatus.${day.status}`) },
            { label: t("reports.lockedBy"), value: day.lockedBy ?? "—" },
            { label: t("reports.lockedAt"), value: day.lockedAt ? formatDateTime(locale, day.lockedAt) : "—" },
          ]}
        />
        {reconciliation ? (
          <ReportStatList
            items={[
              { label: t("reports.sheetVersion"), value: t("reconciliation.versionValue", { n: reconciliation.version }) },
              { label: t("reports.diffCount"), value: formatNumber(locale, reconciliation.diffCount) },
              { label: t("reports.checkedBy"), value: reconciliation.checkedBy ?? t("reports.notChecked") },
            ]}
          />
        ) : (
          <p className="text-sm text-muted-foreground">{t("reports.noReconciliation")}</p>
        )}
      </div>
    </LotSectionCard>
  );
}
