"use client";

import { unitLabel } from "@/components/lots/lot-format";
import { formatYen } from "@/components/trades/trade-format";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatNumber } from "@/lib/i18n/format";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import type { ReconciliationLine } from "@/lib/reconciliation/reconciliation-record";

/** Buyer stays visible while the table scrolls sideways on narrow screens (§10). */
const STICKY = "sticky left-0 z-10 bg-card";

/**
 * SCR-daily-reconciliation-sheet R3 (E08-E13): one row per (buyer, unit), as stored in the sheet.
 * Quantities use the locale number format with the unit label; a line with differences shows a
 * badge with the number, not color alone.
 */
export function ReconciliationLinesTable({ lines }: { lines: ReconciliationLine[] }) {
  const t = useT();
  const locale = useLocale();
  if (lines.length === 0) return <p className="text-sm text-muted-foreground">{t("reconciliation.noTrades")}</p>;
  const qty = (line: ReconciliationLine, value: number) => `${formatNumber(locale, value)} ${unitLabel(t, line.unit)}`;

  return (
    <Table>
      <TableHeader className="[&_th]:whitespace-normal">
        <TableRow>
          <TableHead className={STICKY}>{t("reconciliation.buyer")}</TableHead>
          <TableHead>{t("reconciliation.unit")}</TableHead>
          <TableHead className="text-right">{t("reconciliation.tradeCount")}</TableHead>
          <TableHead className="text-right">{t("reconciliation.tradeQty")}</TableHead>
          <TableHead className="text-right">{t("reconciliation.deliveredQty")}</TableHead>
          <TableHead className="text-right">{t("reconciliation.amount")}</TableHead>
          <TableHead className="text-right">{t("reconciliation.lineDiff")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {lines.map((line) => (
          <TableRow key={`${line.buyer_participant_id}:${line.unit}`}>
            <TableCell className={STICKY}>
              <div className="flex flex-col">
                <span className="font-medium">{line.buyer_code}</span>
                <span className="text-xs text-muted-foreground">{line.buyer_name}</span>
              </div>
            </TableCell>
            <TableCell>{unitLabel(t, line.unit)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatNumber(locale, line.trade_count)}</TableCell>
            <TableCell className="text-right tabular-nums">{qty(line, line.trade_qty)}</TableCell>
            <TableCell className="text-right tabular-nums">{qty(line, line.delivered_qty)}</TableCell>
            <TableCell className="text-right tabular-nums">{formatYen(locale, line.amount)}</TableCell>
            <TableCell className="text-right tabular-nums">
              {line.diff_count > 0 ? <Badge variant="destructive">{formatNumber(locale, line.diff_count)}</Badge> : formatNumber(locale, 0)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
