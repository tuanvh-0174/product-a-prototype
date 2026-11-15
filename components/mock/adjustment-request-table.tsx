"use client";

import { useState } from "react";
import { toast } from "sonner";
import { formatQtyWithUnit } from "@/components/lots/lot-format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import { MOCK_ADJUSTMENTS, type MockAdjustmentStatus } from "@/lib/mock/sample-mock-screen-data";

const STATUS_VARIANT: Record<MockAdjustmentStatus, "warning" | "success" | "destructive"> = {
  pending: "warning",
  approved: "success",
  rejected: "destructive",
};

/**
 * SCR-mock-screens P2 (E20, E21): the sample requests; choosing a pending one shows Approve /
 * Reject, which only announce "Mock" — the row status never changes (BR-006).
 */
export function AdjustmentRequestTable() {
  const t = useT();
  const locale = useLocale();
  const [selected, setSelected] = useState<string | null>(null);
  const pending = MOCK_ADJUSTMENTS.find((row) => row.id === selected && row.status === "pending");
  const notify = () => toast.info(t("mock.noWrite"));

  return (
    <Card>
      <CardContent className="flex flex-col gap-3">
        <Table>
          <TableHeader className="[&_th]:whitespace-normal">
            <TableRow>
              <TableHead>{t("mock.adjustment.select")}</TableHead>
              <TableHead>{t("mock.adjustment.id")}</TableHead>
              <TableHead>{t("mock.adjustment.trade")}</TableHead>
              <TableHead>{t("mock.adjustment.change")}</TableHead>
              <TableHead>{t("common.status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {MOCK_ADJUSTMENTS.map((row) => {
              const qty = (value: number) => formatQtyWithUnit(t, locale, value, row.unitDecimals, row.unit);
              return (
                <TableRow key={row.id} data-state={row.id === selected ? "selected" : undefined}>
                  <TableCell>
                    <input
                      type="radio"
                      name="mock-adjustment"
                      className="size-4 accent-primary"
                      aria-label={t("mock.adjustment.selectRow", { id: row.id })}
                      checked={row.id === selected}
                      onChange={() => setSelected(row.id)}
                    />
                  </TableCell>
                  <TableCell className="font-medium">{row.id}</TableCell>
                  <TableCell>{`${row.tradeCode} · ${row.item}`}</TableCell>
                  <TableCell className="tabular-nums">{`${qty(row.originalQty)} → ${qty(row.proposedQty)}`}</TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[row.status]}>{t(`mock.adjustment.status.${row.status}`)}</Badge>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        {pending ? (
          <div className="flex flex-wrap gap-2">
            <Button onClick={notify}>{t("mock.adjustment.approve")}</Button>
            <Button variant="outline" onClick={notify}>
              {t("mock.adjustment.reject")}
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t("mock.adjustment.selectHint")}</p>
        )}
      </CardContent>
    </Card>
  );
}
