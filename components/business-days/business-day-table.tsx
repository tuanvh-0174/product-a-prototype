"use client";

import Link from "next/link";
import { DayStatusBadge } from "@/components/reconciliation/day-status-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/i18n/format";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import type { BusinessDayRow } from "@/lib/reconciliation/reconciliation-record";

type Props = { rows: BusinessDayRow[]; canLock: boolean; onLock: (date: string) => void };

/**
 * SCR-business-day-lock E01-E06, newest day first. The date opens that day's sheet. DEC-002: the lock
 * button exists for ROLE-005 on 未締め days and is disabled while blockers remain; the reasons are
 * listed as text and tied to the button (aria-describedby). On a phone the table scrolls sideways
 * inside its card (min width) instead of squeezing the columns (§10).
 */
export function BusinessDayTable({ rows, canLock, onLock }: Props) {
  const t = useT();
  const locale = useLocale();

  return (
    <Table className="min-w-[48rem]">
      <TableHeader className="[&_th]:whitespace-normal">
        <TableRow>
          <TableHead>{t("reconciliation.days.date")}</TableHead>
          <TableHead>{t("common.status")}</TableHead>
          <TableHead>{t("reconciliation.days.locked")}</TableHead>
          <TableHead>{t("reconciliation.days.sheet")}</TableHead>
          <TableHead>{t("reconciliation.days.reasons")}</TableHead>
          {canLock && <TableHead />}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          const open = row.status === "未締め";
          const reasonsId = `day-${row.date}-reasons`;
          return (
            <TableRow key={row.date}>
              <TableCell>
                <Link
                  href={`/reconciliation?date=${row.date}`}
                  aria-label={t("reconciliation.days.openSheet", { date: row.date })}
                  className="rounded-sm font-medium tabular-nums underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {row.date}
                </Link>
              </TableCell>
              <TableCell>
                <DayStatusBadge status={row.status} />
              </TableCell>
              <TableCell className="whitespace-normal">
                {row.lockedAt ? t("reconciliation.byAt", { name: row.lockedBy ?? "—", at: formatDateTime(locale, row.lockedAt) }) : "—"}
              </TableCell>
              <TableCell className="whitespace-normal">
                {row.reconciliation
                  ? t("reconciliation.days.sheetValue", {
                      version: row.reconciliation.version,
                      diff: row.reconciliation.diffCount,
                      checker: row.reconciliation.checkedBy ?? t("reconciliation.notChecked"),
                    })
                  : t("reconciliation.days.noSheet")}
              </TableCell>
              <TableCell className="whitespace-normal">
                {open && (
                  <ul id={reasonsId} className="flex flex-col gap-0.5 text-sm">
                    {row.blockers.length === 0 ? (
                      <li className="text-success">{t("reconciliation.days.lockable")}</li>
                    ) : (
                      row.blockers.map((code) => (
                        <li key={code} className="text-warning">
                          {t(`reconciliation.blockers.${code}`)}
                        </li>
                      ))
                    )}
                  </ul>
                )}
              </TableCell>
              {canLock && (
                <TableCell>
                  {open && (
                    <Button size="sm" disabled={row.blockers.length > 0} aria-describedby={reasonsId} onClick={() => onLock(row.date)}>
                      {t("reconciliation.days.lock")}
                    </Button>
                  )}
                </TableCell>
              )}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
