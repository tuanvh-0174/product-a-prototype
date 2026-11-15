"use client";

import Link from "next/link";
import { useState } from "react";
import { LotSectionCard } from "@/components/lots/lot-section-card";
import { QueryStatus } from "@/components/query-status";
import { DayStatusBadge } from "@/components/reconciliation/day-status-badge";
import { ReconciliationActions } from "@/components/reconciliation/reconciliation-actions";
import { ReconciliationLinesTable } from "@/components/reconciliation/reconciliation-lines-table";
import { ReconciliationSummary } from "@/components/reconciliation/reconciliation-summary";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApiQuery } from "@/lib/api/use-api-query";
import { useT } from "@/lib/i18n/i18n-provider";
import type { ReconciliationView } from "@/lib/reconciliation/reconciliation-record";

/**
 * SCR-daily-reconciliation-sheet (GET /api/reconciliations). The date starts from `?date=` (link from
 * the business-day list) or empty, so the server answers for the current business date and says
 * which one (E01). R2-R4 follow DEC-001: the stale warning (E07), the locked / read-only notices and
 * the write area only when canWrite.
 */
export function ReconciliationSheet({ initialDate }: { initialDate?: string }) {
  const t = useT();
  const [date, setDate] = useState(initialDate ?? "");
  const query = useApiQuery<ReconciliationView>(`/api/reconciliations${date ? `?date=${encodeURIComponent(date)}` : ""}`);
  // Keep the last view while the same day reloads after a write; another day shows the loading state.
  const view = !query.error && query.data && (!date || query.data.day.date === date) ? query.data : null;
  const sheet = view?.reconciliation ?? null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="reconciliation-date">{t("reconciliation.businessDate")}</Label>
          <Input
            id="reconciliation-date"
            type="date"
            className="w-40"
            value={date || (view?.day.date ?? "")}
            onChange={(event) => setDate(event.target.value)}
          />
        </div>
        {view && <DayStatusBadge status={view.day.status} />}
        <Link href="/business-days" className={buttonVariants({ variant: "outline", className: "ml-auto" })}>
          {t("reconciliation.toBusinessDays")}
        </Link>
      </div>

      {!view ? (
        <QueryStatus loading={!query.error} error={query.error} isEmpty={false} emptyText="" onRetry={query.reload} />
      ) : (
        <>
          {view.day.status === "締め済み" && (
            <p role="status" className="rounded-lg bg-muted px-3 py-2 text-sm">
              {t("reconciliation.lockedNotice")}
            </p>
          )}
          {view.day.status === "未締め" && !view.canWrite && (
            <p role="status" className="text-sm text-muted-foreground">
              {t("reconciliation.readOnlyNotice")}
            </p>
          )}
          {view.stale && (
            <p role="alert" className="rounded-lg bg-warning/10 px-3 py-2 text-sm font-medium text-warning">
              {t("reconciliation.staleWarning")}
            </p>
          )}

          <LotSectionCard title={t("reconciliation.summaryTitle")}>
            <div aria-live="polite" className="flex flex-col gap-4">
              {sheet ? <ReconciliationSummary sheet={sheet} /> : <p className="text-sm text-muted-foreground">{t("reconciliation.empty")}</p>}
              {view.canWrite && <ReconciliationActions key={sheet?.id ?? "none"} date={view.day.date} sheet={sheet} stale={view.stale} reloading={query.loading} onChanged={query.reload} />}
            </div>
          </LotSectionCard>

          {sheet && (
            <LotSectionCard title={t("reconciliation.linesTitle")}>
              <ReconciliationLinesTable lines={sheet.lines} />
            </LotSectionCard>
          )}
        </>
      )}
    </div>
  );
}
