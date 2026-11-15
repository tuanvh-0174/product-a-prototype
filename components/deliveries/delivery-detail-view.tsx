"use client";

import { DeliveryActions } from "@/components/deliveries/delivery-actions";
import { DeliveryHistoryTable } from "@/components/deliveries/delivery-history-table";
import { DeliveryStatusBadge } from "@/components/deliveries/delivery-status-badge";
import { FACT_LIST, Fact } from "@/components/lots/lot-facts";
import { formatQtyWithUnit } from "@/components/lots/lot-format";
import { LotSectionCard as Section } from "@/components/lots/lot-section-card";
import { QueryStatus } from "@/components/query-status";
import { formatYen } from "@/components/trades/trade-format";
import { useApiQuery } from "@/lib/api/use-api-query";
import type { DeliveryDetail } from "@/lib/deliveries/delivery-record";
import { formatDateTime } from "@/lib/i18n/format";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";

/**
 * SCR-delivery-detail (GET /api/deliveries/{id}): header with status (R1), the trade (R2) and its
 * three quantities, the action area when the server says can_write (R3, DEC-001), and the history
 * (R4). A locked day shows its notice instead of the actions (E13); viewers see no actions at all.
 */
export function DeliveryDetailView({ id }: { id: string }) {
  const t = useT();
  const locale = useLocale();
  const query = useApiQuery<DeliveryDetail>(`/api/deliveries/${id}`);
  const detail = query.data;

  if (!detail) {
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

  const qty = (value: number) => formatQtyWithUnit(t, locale, value, detail.unit_decimals, detail.unit);
  const quantities = [
    { label: t("deliveries.tradeQty"), value: detail.trade_qty },
    { label: t("deliveries.delivered"), value: detail.delivered_qty },
    { label: t("deliveries.remaining"), value: detail.remaining_qty },
  ];
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-lg font-semibold">
          {t("deliveries.tradeCode")} {detail.trade_code}
        </h1>
        <DeliveryStatusBadge status={detail.status} />
      </div>
      {query.error && <QueryStatus loading={false} error={query.error} isEmpty={false} emptyText="" onRetry={query.reload} />}
      {detail.day_locked && (
        <p role="status" className="rounded-lg bg-warning/10 px-3 py-2 text-sm text-warning">
          {t("deliveries.dayLocked")}
        </p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title={t("deliveries.summary")}>
          <dl className={FACT_LIST}>
            <Fact label={t("deliveries.businessDate")}>{detail.business_date}</Fact>
            <Fact label={t("deliveries.kind")}>{t(`enums.tradeKind.${detail.kind}`)}</Fact>
            <Fact label={t("deliveries.lot")}>{detail.lot_code ?? "—"}</Fact>
            <Fact label={t("deliveries.item")}>{detail.item_name ?? "—"}</Fact>
            <Fact label={t("deliveries.buyer")}>{detail.buyer_code ? `${detail.buyer_code} ${detail.buyer_name ?? ""}` : "—"}</Fact>
            <Fact label={t("deliveries.unitPrice")}>{formatYen(locale, detail.unit_price)}</Fact>
            <Fact label={t("deliveries.resultAt")}>{formatDateTime(locale, detail.result_time)}</Fact>
          </dl>
        </Section>
        <Section title={t("deliveries.quantities")}>
          <dl className="grid gap-3 sm:grid-cols-3">
            {quantities.map((item) => (
              <div key={item.label} className="flex flex-col gap-1 rounded-lg bg-muted/50 px-3 py-2">
                <dt className="text-xs text-muted-foreground">{item.label}</dt>
                <dd className="text-lg font-semibold tabular-nums">{qty(item.value)}</dd>
              </div>
            ))}
          </dl>
        </Section>
      </div>

      {detail.can_write && (
        <Section title={t("deliveries.actions")}>
          <DeliveryActions detail={detail} onChanged={query.reload} />
        </Section>
      )}

      <Section title={t("deliveries.history")}>
        <DeliveryHistoryTable detail={detail} />
      </Section>
    </div>
  );
}
