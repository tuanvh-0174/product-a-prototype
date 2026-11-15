"use client";

import { formatQtyWithUnit } from "@/components/lots/lot-format";
import { formatYen } from "@/components/trades/trade-format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/i18n/format";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import type { TradeListItem } from "@/lib/trades/trade-record";

/** Trade code stays visible while the table scrolls sideways on narrow screens. */
const STICKY = "sticky left-0 z-10 bg-card";

/**
 * SCR-trade-list E05: trade code, date, lot, kind, buyer, quantity, unit price, amount, result
 * time — newest result first (FR-352). Read-only: no cancel or adjust action (FR-354).
 */
export function TradeTable({ rows }: { rows: TradeListItem[] }) {
  const t = useT();
  const locale = useLocale();
  return (
    <Table>
      <TableHeader className="[&_th]:whitespace-normal">
        <TableRow>
          <TableHead className={STICKY}>{t("trades.tradeCode")}</TableHead>
          <TableHead>{t("trades.businessDate")}</TableHead>
          <TableHead>{t("trades.lot")}</TableHead>
          <TableHead>{t("trades.kind")}</TableHead>
          <TableHead>{t("trades.buyer")}</TableHead>
          <TableHead className="text-right">{t("trades.qty")}</TableHead>
          <TableHead className="text-right">{t("trades.unitPrice")}</TableHead>
          <TableHead className="text-right">{t("trades.amount")}</TableHead>
          <TableHead>{t("trades.resultAt")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id}>
            <TableCell className={`${STICKY} font-medium`}>{row.trade_code}</TableCell>
            <TableCell>{row.business_date}</TableCell>
            <TableCell>
              <div className="flex flex-col">
                <span>{row.lot?.lot_code ?? "—"}</span>
                <span className="text-xs text-muted-foreground">{row.lot?.item_name ?? "—"}</span>
              </div>
            </TableCell>
            <TableCell>{t(`enums.tradeKind.${row.kind}`)}</TableCell>
            <TableCell>{row.buyer ? `${row.buyer.code} ${row.buyer.name}` : "—"}</TableCell>
            <TableCell className="text-right tabular-nums">
              {row.lot ? formatQtyWithUnit(t, locale, row.qty, row.lot.unit_decimals, row.lot.unit) : row.qty}
            </TableCell>
            <TableCell className="text-right tabular-nums">{formatYen(locale, row.unit_price)}</TableCell>
            <TableCell className="text-right font-medium tabular-nums">{formatYen(locale, row.amount)}</TableCell>
            <TableCell className="tabular-nums">{formatDateTime(locale, row.result_time)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
