"use client";

import type { ReactNode } from "react";
import { formatQtyWithUnit } from "@/components/lots/lot-format";
import { formatDateTime } from "@/lib/i18n/format";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import type { AppraisalRecord, LotDetail } from "@/lib/lots/lot-record";

/** One label / value pair of a lot fact list (`<dl>` with two columns from `sm` up). */
export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </>
  );
}

export const FACT_LIST = "grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[11rem_1fr]";

/** SCR-lot-detail R1 (E03-E06): every stored attribute of the lot (FR-221). */
export function LotAttributes({ lot }: { lot: LotDetail }) {
  const t = useT();
  const locale = useLocale();
  return (
    <dl className={FACT_LIST}>
      <Fact label={t("lots.businessDate")}>{lot.business_date}</Fact>
      <Fact label={t("lots.wholesaler")}>{lot.wholesaler?.name ?? "—"}</Fact>
      <Fact label={t("lots.shipper")}>{lot.shipper}</Fact>
      <Fact label={t("lots.item")}>{lot.item?.name ?? "—"}</Fact>
      <Fact label={t("lots.packageType")}>{lot.package_type?.name ?? "—"}</Fact>
      <Fact label={t("lots.createdAt")}>{formatDateTime(locale, lot.created_at)}</Fact>
      <Fact label={t("lots.createdBy")}>{lot.created_by_name ?? "—"}</Fact>
    </dl>
  );
}

/** SCR-lot-detail R2 (E07 / E08): initial and available quantity with the unit (BR-004). */
export function LotQuantities({ lot }: { lot: LotDetail }) {
  const t = useT();
  const locale = useLocale();
  return (
    <dl className={FACT_LIST}>
      <Fact label={t("lots.initialQty")}>
        <span className="tabular-nums">{formatQtyWithUnit(t, locale, lot.initial_qty, lot.unit_decimals, lot.unit)}</span>
      </Fact>
      <Fact label={t("lots.availableQty")}>
        <span className="text-base font-semibold tabular-nums">
          {formatQtyWithUnit(t, locale, lot.available_qty, lot.unit_decimals, lot.unit)}
        </span>
      </Fact>
    </dl>
  );
}

/** Current appraisal (detail E09, appraisal-screen E02): result, note, who and when; or "not appraised". */
export function CurrentAppraisal({ appraisal }: { appraisal: AppraisalRecord | undefined }) {
  const t = useT();
  const locale = useLocale();
  if (!appraisal) return <p className="text-sm text-muted-foreground">{t("lots.notAppraised")}</p>;
  return (
    <dl className={FACT_LIST}>
      <Fact label={t("lots.appraisal")}>
        <span className="text-base font-semibold">{appraisal.result_label}</span>
      </Fact>
      <Fact label={t("lots.note")}>{appraisal.note ?? "—"}</Fact>
      <Fact label={t("lots.appraisedBy")}>{appraisal.appraised_by_name ?? "—"}</Fact>
      <Fact label={t("lots.appraisedAt")}>{formatDateTime(locale, appraisal.appraised_at)}</Fact>
    </dl>
  );
}
