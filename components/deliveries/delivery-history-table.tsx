"use client";

import { formatQtyWithUnit } from "@/components/lots/lot-format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { DeliveryDetail } from "@/lib/deliveries/delivery-record";
import { formatDateTime } from "@/lib/i18n/format";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";

/** SCR-delivery-detail R4 / E12: every piece, oldest first (append-only history). */
export function DeliveryHistoryTable({ detail }: { detail: DeliveryDetail }) {
  const t = useT();
  const locale = useLocale();
  if (detail.pieces.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("deliveries.historyEmpty")}</p>;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-12">{t("deliveries.pieceNo")}</TableHead>
          <TableHead>{t("deliveries.recordedAt")}</TableHead>
          <TableHead className="text-right">{t("trades.qty")}</TableHead>
          <TableHead>{t("deliveries.recordedBy")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {detail.pieces.map((piece, index) => (
          <TableRow key={piece.id}>
            <TableCell className="tabular-nums">{index + 1}</TableCell>
            <TableCell className="tabular-nums">{formatDateTime(locale, piece.recorded_at)}</TableCell>
            <TableCell className="text-right tabular-nums">
              {formatQtyWithUnit(t, locale, piece.qty, detail.unit_decimals, detail.unit)}
            </TableCell>
            <TableCell>{piece.recorded_by_name ?? "—"}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
