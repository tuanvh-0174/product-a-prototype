"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ReportDayBanner } from "@/components/daily-report/report-day-banner";
import { ReportDeliveriesBlock } from "@/components/daily-report/report-deliveries-block";
import { ReportLotsBlock } from "@/components/daily-report/report-lots-block";
import { ReportReconciliationBlock } from "@/components/daily-report/report-reconciliation-block";
import { ReportTradesBlock } from "@/components/daily-report/report-trades-block";
import { MockBadge } from "@/components/mock-badge";
import { QueryStatus } from "@/components/query-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApiQuery } from "@/lib/api/use-api-query";
import { useT } from "@/lib/i18n/i18n-provider";
import type { DailyReport } from "@/lib/reports/daily-report-record";

/**
 * SCR-daily-report (GET /api/reports/daily). The date starts empty, so the server answers for the
 * current business date and says which one (E01). The CSV and print buttons are Mock (FR-401 /
 * FR-402): a notice only, no download, no print dialog, no API call. Errors (unknown day, 403)
 * replace every block.
 */
export function DailyReportView() {
  const t = useT();
  const [date, setDate] = useState("");
  const query = useApiQuery<DailyReport>(`/api/reports/daily${date ? `?date=${encodeURIComponent(date)}` : ""}`);
  const report = query.loading || query.error ? null : query.data;
  const noDay = query.error && query.errorStatus === 422;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="report-date">{t("reports.businessDate")}</Label>
          <Input id="report-date" type="date" className="w-40" value={date || (query.data?.date ?? "")} onChange={(event) => setDate(event.target.value)} />
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => toast.info(t("reports.exportMock"))}>
            {t("reports.exportCsv")} <MockBadge />
          </Button>
          <Button variant="outline" onClick={() => toast.info(t("reports.printMock"))}>
            {t("reports.print")} <MockBadge />
          </Button>
        </div>
      </div>

      {!report ? (
        <QueryStatus
          loading={query.loading}
          error={noDay ? t("reports.noBusinessDay") : query.error}
          isEmpty={false}
          emptyText=""
          onRetry={noDay ? undefined : query.reload}
        />
      ) : (
        <>
          <ReportDayBanner day={report.day} />
          <ReportLotsBlock lots={report.lots} />
          <ReportTradesBlock trades={report.trades} />
          <ReportDeliveriesBlock deliveries={report.deliveries} />
          <ReportReconciliationBlock day={report.day} reconciliation={report.reconciliation} />
        </>
      )}
    </div>
  );
}
