"use client";

import { useState } from "react";
import { FilterSelect } from "@/components/filter-select";
import { QueryStatus } from "@/components/query-status";
import { TradeTable } from "@/components/trades/trade-table";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApiQuery } from "@/lib/api/use-api-query";
import { useT } from "@/lib/i18n/i18n-provider";
import { TRADE_KINDS, type TradeListPage } from "@/lib/trades/trade-record";

type Filters = { business_date: string; lot_id: string; buyer_id: string; kind: string };
const NO_FILTERS: Filters = { business_date: "", lot_id: "", buyer_id: "", kind: "" };

/**
 * SCR-trade-list R2-R4 (GET /api/trades). The date starts empty, so the server answers for the
 * current business date and says which one (shown in E01). A filter change goes back to page 1;
 * the lot / buyer choices are the ones that traded on that date.
 */
export function TradeList() {
  const t = useT();
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [page, setPage] = useState(1);
  const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== ""));
  if (page > 1) params.set("page", String(page));
  const query = useApiQuery<TradeListPage>(`/api/trades?${params.toString()}`);
  const data = query.loading || query.error ? null : query.data;
  const rows = data?.rows ?? [];
  const pages = data ? Math.max(1, Math.ceil(data.total / data.page_size)) : 1;
  const shownDate = filters.business_date || (query.data?.business_date ?? "");
  const choices = query.data?.filters ?? { lots: [], buyers: [] };

  function update(key: keyof Filters, value: string) {
    // A new date has other lots and buyers: their filters would match nothing.
    setFilters((current) => (key === "business_date" ? { ...NO_FILTERS, kind: current.kind, business_date: value } : { ...current, [key]: value }));
    setPage(1);
  }

  const select = (id: string, key: keyof Filters, label: string, options: { value: string; label: string }[]) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <FilterSelect id={id} className="max-w-56" value={filters[key]} placeholder={t("common.all")} options={options} onChange={(event) => update(key, event.target.value)} />
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <div role="search" aria-label={t("trades.filterAria")} className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="trade-filter-date">{t("trades.businessDate")}</Label>
          <Input id="trade-filter-date" type="date" className="w-40" value={shownDate} onChange={(event) => update("business_date", event.target.value)} />
        </div>
        {select("trade-filter-lot", "lot_id", t("trades.lot"), choices.lots.map((lot) => ({ value: lot.id, label: lot.lot_code })))}
        {select("trade-filter-buyer", "buyer_id", t("trades.buyer"), choices.buyers.map((buyer) => ({ value: buyer.id, label: `${buyer.code} ${buyer.name}` })))}
        {select("trade-filter-kind", "kind", t("trades.kind"), TRADE_KINDS.map((kind) => ({ value: kind, label: t(`enums.tradeKind.${kind}`) })))}
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3">
          <QueryStatus loading={query.loading} error={query.error} isEmpty={rows.length === 0} emptyText={t("trades.emptyFiltered")} onRetry={query.reload} />
          {rows.length > 0 && <TradeTable rows={rows} />}
          {data && data.total > 0 && (
            <nav aria-label={t("trades.pageOf", { page, pages })} className="flex flex-wrap items-center gap-3 text-sm">
              <span className="text-muted-foreground">
                {t("trades.total", { total: data.total })} · {t("trades.pageOf", { page, pages })}
              </span>
              {pages > 1 && (
                <span className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                    {t("trades.prevPage")}
                  </Button>
                  <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                    {t("trades.nextPage")}
                  </Button>
                </span>
              )}
            </nav>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
