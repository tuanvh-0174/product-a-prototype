"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { DeliveryStatusBadge } from "@/components/deliveries/delivery-status-badge";
import { formatQtyWithUnit } from "@/components/lots/lot-format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { DeliveryListItem } from "@/lib/deliveries/delivery-record";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";

/** Trade code stays visible while the table scrolls sideways on narrow screens (SCR-delivery-list §10). */
const STICKY = "sticky left-0 z-10 bg-card";

/** SCR-delivery-list E06-E12: one row per delivery; the trade code (and the row) opens the detail. */
export function DeliveryTable({ rows }: { rows: DeliveryListItem[] }) {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();
  const qty = (row: DeliveryListItem, value: number) => formatQtyWithUnit(t, locale, value, row.unit_decimals, row.unit);

  return (
    <Table>
      <TableHeader className="[&_th]:whitespace-normal">
        <TableRow>
          <TableHead className={STICKY}>{t("deliveries.tradeCode")}</TableHead>
          <TableHead>{t("deliveries.item")}</TableHead>
          <TableHead>{t("deliveries.buyer")}</TableHead>
          <TableHead className="text-right">{t("deliveries.tradeQty")}</TableHead>
          <TableHead className="text-right">{t("deliveries.delivered")}</TableHead>
          <TableHead className="text-right">{t("deliveries.remaining")}</TableHead>
          <TableHead>{t("common.status")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id} className="cursor-pointer" onClick={() => router.push(`/deliveries/${row.id}`)}>
            <TableCell className={STICKY}>
              <Link
                href={`/deliveries/${row.id}`}
                className="rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {row.trade_code}
              </Link>
            </TableCell>
            <TableCell>
              <div className="flex flex-col">
                <span>{row.item_name ?? "—"}</span>
                <span className="text-xs text-muted-foreground">{row.lot_code ?? "—"}</span>
              </div>
            </TableCell>
            <TableCell>{row.buyer_name ?? "—"}</TableCell>
            <TableCell className="text-right tabular-nums">{qty(row, row.trade_qty)}</TableCell>
            <TableCell className="text-right tabular-nums">{qty(row, row.delivered_qty)}</TableCell>
            <TableCell className="text-right font-medium tabular-nums">{qty(row, row.remaining_qty)}</TableCell>
            <TableCell>
              <DeliveryStatusBadge status={row.status} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
