"use client";

import { CurrentAppraisal, Fact, FACT_LIST } from "@/components/lots/lot-facts";
import { formatQtyWithUnit } from "@/components/lots/lot-format";
import { LotSectionCard } from "@/components/lots/lot-section-card";
import { LotStatusBadge } from "@/components/lots/lot-status-badge";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import type { LotDetail } from "@/lib/lots/lot-record";

/**
 * SCR-lot-appraisal R1 (read-only): lot code, item / package type, quantities and status (E01),
 * plus the current result (E02) once the lot has one — after a 409 STALE_LOT reload this is the
 * other user's result the appraiser must look at before saving again.
 */
export function AppraisalLotSummary({ lot }: { lot: LotDetail }) {
  const t = useT();
  const locale = useLocale();
  const current = lot.appraisals[0];
  const qty = (value: number) => formatQtyWithUnit(t, locale, value, lot.unit_decimals, lot.unit);

  return (
    <div className="flex flex-col gap-4">
      <LotSectionCard title={t("lots.attributes")}>
        <dl className={FACT_LIST}>
          <Fact label={t("lots.lotCode")}>{lot.lot_code}</Fact>
          <Fact label={t("common.status")}>
            <LotStatusBadge status={lot.status} />
          </Fact>
          <Fact label={t("lots.item")}>{lot.item?.name ?? "—"}</Fact>
          <Fact label={t("lots.packageType")}>{lot.package_type?.name ?? "—"}</Fact>
          <Fact label={t("lots.initialQty")}>
            <span className="tabular-nums">{qty(lot.initial_qty)}</span>
          </Fact>
          <Fact label={t("lots.availableQty")}>
            <span className="tabular-nums">{qty(lot.available_qty)}</span>
          </Fact>
        </dl>
      </LotSectionCard>
      {current && (
        <LotSectionCard title={t("lots.currentAppraisal")}>
          <CurrentAppraisal appraisal={current} />
        </LotSectionCard>
      )}
    </div>
  );
}
