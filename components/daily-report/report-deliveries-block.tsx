"use client";

import { ReportStatList } from "@/components/daily-report/report-stat-list";
import { DeliveryStatusBadge } from "@/components/deliveries/delivery-status-badge";
import { formatQtyWithUnit } from "@/components/lots/lot-format";
import { LotSectionCard } from "@/components/lots/lot-section-card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DELIVERY_STATUSES } from "@/lib/deliveries/delivery-record";
import { formatNumber } from "@/lib/i18n/format";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import type { DailyReport } from "@/lib/reports/daily-report-record";

/** SCR-daily-report R5 (E09, E10, FR-204): deliveries by status and every delivery not yet 完了. */
export function ReportDeliveriesBlock({ deliveries }: { deliveries: DailyReport["deliveries"] }) {
  const t = useT();
  const locale = useLocale();

  return (
    <LotSectionCard title={t("reports.deliveriesTitle")}>
      <div className="flex flex-col gap-4">
        <ReportStatList
          items={[
            { label: t("reports.deliveriesTotal"), value: formatNumber(locale, deliveries.total) },
            ...DELIVERY_STATUSES.map((status) => ({
              label: t(`enums.deliveryStatus.${status}`),
              value: formatNumber(locale, deliveries.byStatus[status] ?? 0),
            })),
          ]}
        />
        <h3 className="text-sm font-medium">{t("reports.outstandingTitle")}</h3>
        {deliveries.outstanding.length === 0 ? (
          <p className="text-sm text-muted-foreground">{deliveries.total === 0 ? t("reports.noData") : t("reports.outstandingEmpty")}</p>
        ) : (
          <Table>
            <TableHeader className="[&_th]:whitespace-normal">
              <TableRow>
                <TableHead>{t("reports.tradeCode")}</TableHead>
                <TableHead>{t("reports.buyer")}</TableHead>
                <TableHead className="text-right">{t("reports.qty")}</TableHead>
                <TableHead className="text-right">{t("reports.delivered")}</TableHead>
                <TableHead className="text-right">{t("reports.remaining")}</TableHead>
                <TableHead>{t("common.status")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {deliveries.outstanding.map((row) => {
                const qty = (value: number) => formatQtyWithUnit(t, locale, value, row.unitDecimals, row.unit);
                return (
                  <TableRow key={row.tradeCode}>
                    <TableCell className="font-medium">{row.tradeCode}</TableCell>
                    <TableCell>{`${row.buyerCode} ${row.buyer}`}</TableCell>
                    <TableCell className="text-right tabular-nums">{qty(row.qty)}</TableCell>
                    <TableCell className="text-right tabular-nums">{qty(row.delivered)}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{qty(row.remaining)}</TableCell>
                    <TableCell>
                      <DeliveryStatusBadge status={row.status} />
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </LotSectionCard>
  );
}
