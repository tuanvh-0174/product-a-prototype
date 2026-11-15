"use client";

import { ReportStatList } from "@/components/daily-report/report-stat-list";
import { formatQtyWithUnit } from "@/components/lots/lot-format";
import { LotSectionCard } from "@/components/lots/lot-section-card";
import { formatYen } from "@/components/trades/trade-format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatNumber } from "@/lib/i18n/format";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import type { DailyReport } from "@/lib/reports/daily-report-record";

/**
 * SCR-daily-report R4 (E07, E08, FR-203, BR-001): total count and amount, per kind, then one row
 * per (kind, item, unit) — quantities never add across units, so there is no overall quantity.
 */
export function ReportTradesBlock({ trades }: { trades: DailyReport["trades"] }) {
  const t = useT();
  const locale = useLocale();

  return (
    <LotSectionCard title={t("reports.tradesTitle")}>
      <div className="flex flex-col gap-4">
        <ReportStatList
          items={[
            { label: t("reports.tradeCount"), value: formatNumber(locale, trades.count) },
            { label: t("reports.tradeAmount"), value: formatYen(locale, trades.amount) },
            ...trades.byKind.map((row) => ({
              label: t(`enums.tradeKind.${row.kind}`),
              value: `${formatNumber(locale, row.count)} · ${formatYen(locale, row.amount)}`,
            })),
          ]}
        />
        {trades.byItem.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("reports.noData")}</p>
        ) : (
          <Table>
            <TableHeader className="[&_th]:whitespace-normal">
              <TableRow>
                <TableHead>{t("reports.kind")}</TableHead>
                <TableHead>{t("reports.item")}</TableHead>
                <TableHead className="text-right">{t("reports.trades")}</TableHead>
                <TableHead className="text-right">{t("reports.qty")}</TableHead>
                <TableHead className="text-right">{t("reports.amount")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {trades.byItem.map((row) => (
                <TableRow key={`${row.kind}:${row.item}:${row.unit}`}>
                  <TableCell>{t(`enums.tradeKind.${row.kind}`)}</TableCell>
                  <TableCell>{row.item}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(locale, row.count)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatQtyWithUnit(t, locale, row.qty, row.unitDecimals, row.unit)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatYen(locale, row.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </LotSectionCard>
  );
}
