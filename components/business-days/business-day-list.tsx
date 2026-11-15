"use client";

import { useState } from "react";
import { BusinessDayTable } from "@/components/business-days/business-day-table";
import { LockDayDialog } from "@/components/business-days/lock-day-dialog";
import { QueryStatus } from "@/components/query-status";
import { Card, CardContent } from "@/components/ui/card";
import { useApiQuery } from "@/lib/api/use-api-query";
import { useT } from "@/lib/i18n/i18n-provider";
import type { BusinessDayRow } from "@/lib/reconciliation/reconciliation-record";

/**
 * SCR-business-day-lock R2 + R3 (GET /api/business-days). `canLock` (ROLE-005) only decides whether
 * the lock buttons render (DEC-002); the dialog (R3) names the day and warns that a lock is final.
 * After any answer the list reloads, so the row shows the server's state.
 */
export function BusinessDayList({ canLock }: { canLock: boolean }) {
  const t = useT();
  const query = useApiQuery<BusinessDayRow[]>("/api/business-days");
  const [locking, setLocking] = useState<string | null>(null);
  const rows = query.error ? [] : (query.data ?? []);

  return (
    <Card>
      <CardContent className="flex flex-col gap-2">
        <QueryStatus
          loading={query.loading && !query.data}
          error={query.error}
          isEmpty={rows.length === 0}
          emptyText={t("reconciliation.days.empty")}
          onRetry={query.reload}
        />
        {rows.length > 0 && <BusinessDayTable rows={rows} canLock={canLock} onLock={setLocking} />}
        {canLock && <LockDayDialog date={locking} onClose={() => setLocking(null)} onChanged={query.reload} />}
      </CardContent>
    </Card>
  );
}
