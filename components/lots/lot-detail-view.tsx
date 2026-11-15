"use client";

import Link from "next/link";
import { AppraisalHistoryTable } from "@/components/lots/appraisal-history-table";
import { CurrentAppraisal, LotAttributes, LotQuantities } from "@/components/lots/lot-facts";
import { LotSectionCard as Section } from "@/components/lots/lot-section-card";
import { LotStatusBadge } from "@/components/lots/lot-status-badge";
import { QueryStatus } from "@/components/query-status";
import { buttonVariants } from "@/components/ui/button";
import { useApiQuery } from "@/lib/api/use-api-query";
import { useT } from "@/lib/i18n/i18n-provider";
import type { LotDetail } from "@/lib/lots/lot-record";

type Props = { id: string; canAppraise: boolean };

/**
 * SCR-lot-detail (GET /api/lots/{id}): attributes, quantities, the current appraisal and the
 * history. DEC-001: "Record appraisal" only for ROLE-002 and a lot that is not 確定 (display
 * only; the API and the RPC refuse the same cases).
 */
export function LotDetailView({ id, canAppraise }: Props) {
  const t = useT();
  const query = useApiQuery<LotDetail>(`/api/lots/${id}`);
  const lot = query.data;

  if (!lot) {
    return (
      <QueryStatus
        loading={query.loading}
        error={query.error}
        isEmpty={false}
        emptyText=""
        onRetry={query.errorStatus === 404 ? undefined : query.reload}
      />
    );
  }

  const canRecord = canAppraise && lot.status !== "確定";
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-lg font-semibold">
          {t("lots.lotCode")} {lot.lot_code}
        </h1>
        <LotStatusBadge status={lot.status} />
      </div>
      {query.error && <QueryStatus loading={false} error={query.error} isEmpty={false} emptyText="" onRetry={query.reload} />}

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title={t("lots.attributes")}>
          <LotAttributes lot={lot} />
        </Section>
        <div className="flex flex-col gap-4">
          <Section title={t("lots.quantities")}>
            <LotQuantities lot={lot} />
          </Section>
          <Section
            title={t("lots.currentAppraisal")}
            action={
              canRecord && (
                <Link href={`/lots/${lot.id}/appraisal`} className={buttonVariants({ size: "sm" })}>
                  {t("lots.recordAppraisal")}
                </Link>
              )
            }
          >
            <CurrentAppraisal appraisal={lot.appraisals[0]} />
          </Section>
        </div>
      </div>

      <Section title={t("lots.history")}>
        <AppraisalHistoryTable appraisals={lot.appraisals} />
      </Section>
    </div>
  );
}
