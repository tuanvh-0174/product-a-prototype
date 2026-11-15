"use client";

import { formatDateTime } from "@/lib/i18n/format";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import type { DailyReport } from "@/lib/reports/daily-report-record";

/**
 * SCR-daily-report E04 (DEC-001, B29): a 締め済み day shows final figures with who locked it and when;
 * a 未締め day says the figures are provisional. Written out as text, not color alone.
 */
export function ReportDayBanner({ day }: { day: DailyReport["day"] }) {
  const t = useT();
  const locale = useLocale();
  if (day.status === "締め済み") {
    return (
      <div role="status" className="flex flex-col gap-0.5 rounded-lg bg-success/10 px-3 py-2 text-sm text-success">
        <span className="font-medium">{t("reports.bannerLocked")}</span>
        {day.lockedAt && (
          <span>{t("reports.bannerLockedBy", { name: day.lockedBy ?? "—", at: formatDateTime(locale, day.lockedAt) })}</span>
        )}
      </div>
    );
  }
  return (
    <p role="status" className="rounded-lg bg-warning/10 px-3 py-2 text-sm font-medium text-warning">
      {t("reports.bannerOpen")}
    </p>
  );
}
