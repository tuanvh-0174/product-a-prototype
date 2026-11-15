"use client";

import { ReportStatList } from "@/components/daily-report/report-stat-list";
import { LotSectionCard } from "@/components/lots/lot-section-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatNumber } from "@/lib/i18n/format";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import { LOT_STATUSES, type DailyReport } from "@/lib/reports/daily-report-record";

/** SCR-daily-report R3 (E05, E06, FR-202): lots by status, appraised lots and their current results. */
export function ReportLotsBlock({ lots }: { lots: DailyReport["lots"] }) {
  const t = useT();
  const locale = useLocale();
  const n = (value: number) => formatNumber(locale, value);

  return (
    <LotSectionCard title={t("reports.lotsTitle")}>
      <div className="flex flex-col gap-4">
        <ReportStatList
          items={[
            { label: t("reports.lotsTotal"), value: n(lots.total) },
            ...LOT_STATUSES.map((status) => ({ label: t(`enums.lotStatus.${status}`), value: n(lots.byStatus[status] ?? 0) })),
            { label: t("reports.appraisedCount"), value: n(lots.appraisedCount) },
          ]}
        />
        {lots.appraisalByResult.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("reports.appraisalResult")}</TableHead>
                <TableHead className="text-right">{t("reports.count")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lots.appraisalByResult.map((row) => (
                <TableRow key={row.result}>
                  <TableCell>{row.label}</TableCell>
                  <TableCell className="text-right tabular-nums">{n(row.count)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          lots.total === 0 && <p className="text-sm text-muted-foreground">{t("reports.noData")}</p>
        )}
      </div>
    </LotSectionCard>
  );
}
