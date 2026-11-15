"use client";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDateTime } from "@/lib/i18n/format";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import type { AppraisalRecord } from "@/lib/lots/lot-record";

/** SCR-lot-detail R4 / E10: every appraisal of the lot, newest first; older rows are never changed (FR-235). */
export function AppraisalHistoryTable({ appraisals }: { appraisals: AppraisalRecord[] }) {
  const t = useT();
  const locale = useLocale();
  if (appraisals.length === 0) {
    return <p className="text-sm text-muted-foreground">{t("lots.historyEmpty")}</p>;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>{t("lots.appraisedAt")}</TableHead>
          <TableHead>{t("lots.appraisal")}</TableHead>
          <TableHead>{t("lots.note")}</TableHead>
          <TableHead>{t("lots.appraisedBy")}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {appraisals.map((row) => (
          <TableRow key={row.id}>
            <TableCell className="tabular-nums">{formatDateTime(locale, row.appraised_at)}</TableCell>
            <TableCell className="font-medium">{row.result_label}</TableCell>
            <TableCell className="max-w-md whitespace-normal">{row.note ?? "—"}</TableCell>
            <TableCell>{row.appraised_by_name ?? "—"}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
