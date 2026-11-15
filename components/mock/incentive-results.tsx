"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { FilterSelect } from "@/components/filter-select";
import { formatYen } from "@/components/trades/trade-format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatNumber } from "@/lib/i18n/format";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import { MOCK_INCENTIVE_PERIODS } from "@/lib/mock/sample-mock-screen-data";

/**
 * SCR-mock-screens P3 (E30-E32): 完納奨励金 sample results of a period; a buyer row opens P4.
 * Calculate / Finalize only announce "Mock" (BR-006).
 */
export function IncentiveResults() {
  const t = useT();
  const locale = useLocale();
  const [period, setPeriod] = useState(MOCK_INCENTIVE_PERIODS[0].period);
  const current = MOCK_INCENTIVE_PERIODS.find((entry) => entry.period === period) ?? MOCK_INCENTIVE_PERIODS[0];
  const notify = () => toast.info(t("mock.noWrite"));

  return (
    <Card>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="mock-period">{t("mock.incentive.period")}</Label>
            <FilterSelect
              id="mock-period"
              className="h-10"
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
              options={MOCK_INCENTIVE_PERIODS.map((entry) => ({ value: entry.period, label: entry.period }))}
            />
          </div>
          <div className="ml-auto flex gap-2">
            <Button variant="outline" onClick={notify}>
              {t("mock.incentive.calculate")}
            </Button>
            <Button onClick={notify}>{t("mock.incentive.finalize")}</Button>
          </div>
        </div>
        <Table>
          <TableHeader className="[&_th]:whitespace-normal">
            <TableRow>
              <TableHead>{t("mock.incentive.buyer")}</TableHead>
              <TableHead className="text-right">{t("mock.incentive.eligibleAmount")}</TableHead>
              <TableHead className="text-right">{t("mock.incentive.rate")}</TableHead>
              <TableHead>{t("mock.incentive.result")}</TableHead>
              <TableHead className="text-right">{t("mock.incentive.amount")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {current.rows.map((row) => (
              <TableRow key={row.buyerCode}>
                <TableCell>
                  <Link
                    href={`/mock/incentive/${row.buyerCode}?period=${current.period}`}
                    aria-label={t("mock.incentive.openDetail", { name: row.buyerName })}
                    className="rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {`${row.buyerCode} ${row.buyerName}`}
                  </Link>
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatYen(locale, row.eligibleAmount)}</TableCell>
                <TableCell className="text-right tabular-nums">{`${formatNumber(locale, row.rate)}%`}</TableCell>
                <TableCell>
                  <Badge variant={row.eligible ? "success" : "secondary"}>
                    {row.eligible ? t("mock.incentive.eligible") : t("mock.incentive.notEligible")}
                  </Badge>
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatYen(locale, row.incentive)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
