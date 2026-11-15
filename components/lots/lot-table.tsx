"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatQtyWithUnit } from "@/components/lots/lot-format";
import { LotStatusBadge } from "@/components/lots/lot-status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import type { LotListItem } from "@/lib/lots/lot-record";

/** Lot code stays visible while the table scrolls sideways on narrow screens (SCR-lot-list §10). */
const STICKY = "sticky left-0 z-10 bg-card";

/** SCR-lot-list E05-E10 (+ date, wholesaler / shipper, item / package type): one row per lot; the code (and the row) opens the detail. */
export function LotTable({ rows }: { rows: LotListItem[] }) {
  const t = useT();
  const locale = useLocale();
  const router = useRouter();

  return (
    <Table>
      {/* Headers may wrap ("Available / quantity"), so all columns fit a laptop-width card. */}
      <TableHeader className="[&_th]:whitespace-normal">
        <TableRow>
          <TableHead className={STICKY}>{t("lots.lotCode")}</TableHead>
          <TableHead>{t("lots.businessDate")}</TableHead>
          <TableHead>{t("lots.wholesalerShipper")}</TableHead>
          <TableHead>{t("lots.itemPackage")}</TableHead>
          <TableHead className="text-right">{t("lots.initialQty")}</TableHead>
          <TableHead className="text-right">{t("lots.availableQty")}</TableHead>
          <TableHead>{t("common.status")}</TableHead>
          <TableHead>{t("lots.appraisal")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.id} className="cursor-pointer" onClick={() => router.push(`/lots/${row.id}`)}>
            <TableCell className={STICKY}>
              <Link
                href={`/lots/${row.id}`}
                className="rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {row.lot_code}
              </Link>
            </TableCell>
            <TableCell>{row.business_date}</TableCell>
            <TableCell>
              <TwoLines first={row.wholesaler?.name ?? "—"} second={row.shipper} />
            </TableCell>
            <TableCell>
              <TwoLines first={row.item?.name ?? "—"} second={row.package_type?.name ?? "—"} />
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {formatQtyWithUnit(t, locale, row.initial_qty, row.unit_decimals, row.unit)}
            </TableCell>
            <TableCell className="text-right tabular-nums">
              {formatQtyWithUnit(t, locale, row.available_qty, row.unit_decimals, row.unit)}
            </TableCell>
            <TableCell>
              <LotStatusBadge status={row.status} />
            </TableCell>
            <TableCell className={row.current_appraisal ? undefined : "text-muted-foreground"}>
              {row.current_appraisal?.result_label ?? t("lots.notAppraised")}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** Two related values in one cell (wholesaler / shipper, item / package type), so the table fits a laptop width. */
function TwoLines({ first, second }: { first: string; second: string }) {
  return (
    <div className="flex flex-col">
      <span>{first}</span>
      <span className="text-xs text-muted-foreground">{second}</span>
    </div>
  );
}
