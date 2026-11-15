"use client";

import { Badge } from "@/components/ui/badge";
import { formatDateTime, formatNumber } from "@/lib/i18n/format";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import type { ReconciliationSheet } from "@/lib/reconciliation/reconciliation-record";

/**
 * SCR-daily-reconciliation-sheet R2 (E03-E06): version, the 暫定 label, 差異件数, 確認者 with time,
 * 備考 and who built the version. Read-only text; the actions live in ReconciliationActions.
 */
export function ReconciliationSummary({ sheet }: { sheet: ReconciliationSheet }) {
  const t = useT();
  const locale = useLocale();
  const byAt = (name: string | null, at: string | null) => (name && at ? t("reconciliation.byAt", { name, at: formatDateTime(locale, at) }) : null);

  return (
    <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
      <div className="flex flex-col gap-1">
        <dt className="text-muted-foreground">{t("reconciliation.version")}</dt>
        <dd className="flex items-center gap-2 font-medium">
          {t("reconciliation.versionValue", { n: sheet.version })}
          <Badge variant="secondary">{t(`enums.reconciliationStatus.${sheet.status}` as "enums.reconciliationStatus.暫定")}</Badge>
        </dd>
      </div>
      <div className="flex flex-col gap-1">
        <dt className="text-muted-foreground">{t("reconciliation.diffCount")}</dt>
        <dd className="font-medium tabular-nums">
          {sheet.diffCount > 0 ? <Badge variant="destructive">{formatNumber(locale, sheet.diffCount)}</Badge> : formatNumber(locale, 0)}
        </dd>
      </div>
      <div className="flex flex-col gap-1">
        <dt className="text-muted-foreground">{t("reconciliation.checkedBy")}</dt>
        <dd>{byAt(sheet.checkedBy, sheet.checkedAt) ?? t("reconciliation.notChecked")}</dd>
      </div>
      <div className="flex flex-col gap-1">
        <dt className="text-muted-foreground">{t("reconciliation.createdBy")}</dt>
        <dd>{byAt(sheet.createdBy, sheet.createdAt) ?? "—"}</dd>
      </div>
      {sheet.checkedBy && (
        <div className="flex flex-col gap-1 sm:col-span-2 lg:col-span-4">
          <dt className="text-muted-foreground">{t("reconciliation.note")}</dt>
          <dd className="whitespace-pre-wrap">{sheet.note ?? "—"}</dd>
        </div>
      )}
    </dl>
  );
}
