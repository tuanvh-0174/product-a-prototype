"use client";

import { useState } from "react";
import { FilterSelect } from "@/components/filter-select";
import { LotTable } from "@/components/lots/lot-table";
import { QueryStatus } from "@/components/query-status";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApiQuery } from "@/lib/api/use-api-query";
import { useT } from "@/lib/i18n/i18n-provider";
import { LIST_MAX_ROWS, LOT_STATUSES, type LotListItem, type LotMasters } from "@/lib/lots/lot-record";

/**
 * SCR-lot-list R2/R3. The filter options (wholesalers, items) and the default business date
 * come from GET /api/lot-masters, so the table is only requested once they are known: the
 * first request is already filtered by the current business date (FR-203).
 */
export function LotList() {
  const masters = useApiQuery<LotMasters>("/api/lot-masters");
  if (!masters.data) {
    return (
      <QueryStatus loading={masters.loading} error={masters.error} isEmpty={false} emptyText="" onRetry={masters.reload} />
    );
  }
  return <FilteredLotList masters={masters.data} />;
}

type Filters = { business_date: string; status: string; wholesaler_id: string; item_id: string };
const NO_FILTERS: Filters = { business_date: "", status: "", wholesaler_id: "", item_id: "" };

/** E01-E04 filters (AND, FR-201) and the table (E05-E10). Data: GET /api/lots. */
function FilteredLotList({ masters }: { masters: LotMasters }) {
  const t = useT();
  const [filters, setFilters] = useState<Filters>({ ...NO_FILTERS, business_date: masters.business_date ?? "" });
  const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value !== ""));
  const query = useApiQuery<LotListItem[]>(`/api/lots?${params.toString()}`);
  // Only the current filter's own result is listed (never stale rows next to an error).
  const rows = query.loading || query.error ? [] : (query.data ?? []);
  const hasFilter = Object.values(filters).some((value) => value !== "");

  const update = (key: keyof Filters) => (value: string) => setFilters((current) => ({ ...current, [key]: value }));
  const statusOptions = LOT_STATUSES.map((status) => ({ value: status, label: t(`enums.lotStatus.${status}`) }));
  const wholesalerOptions = masters.wholesalers.map((row) => ({ value: row.id, label: row.name }));
  const itemOptions = masters.items.map((row) => ({ value: row.id, label: row.name }));

  return (
    <div className="flex flex-col gap-4">
      <div role="search" aria-label={t("lots.filterAria")} className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filter-date">{t("lots.businessDate")}</Label>
          <Input
            id="filter-date"
            type="date"
            className="w-40"
            value={filters.business_date}
            onChange={(event) => update("business_date")(event.target.value)}
          />
        </div>
        <Filter id="filter-status" label={t("common.status")} value={filters.status} options={statusOptions} onChange={update("status")} />
        <Filter id="filter-wholesaler" label={t("lots.wholesaler")} value={filters.wholesaler_id} options={wholesalerOptions} onChange={update("wholesaler_id")} />
        <Filter id="filter-item" label={t("lots.item")} value={filters.item_id} options={itemOptions} onChange={update("item_id")} />
      </div>

      <Card>
        <CardContent className="flex flex-col gap-2">
          <QueryStatus
            loading={query.loading}
            error={query.error}
            isEmpty={rows.length === 0}
            emptyText={t("lots.emptyFiltered")}
            onRetry={query.reload}
            emptyAction={
              hasFilter && (
                <Button variant="outline" size="sm" onClick={() => setFilters(NO_FILTERS)}>
                  {t("common.clearFilters")}
                </Button>
              )
            }
          />
          {rows.length > 0 && <LotTable rows={rows} />}
          {rows.length >= LIST_MAX_ROWS && (
            <p className="text-xs text-muted-foreground">{t("lots.truncated", { max: LIST_MAX_ROWS })}</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

type FilterProps = {
  id: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
};

function Filter({ id, label, value, options, onChange }: FilterProps) {
  const t = useT();
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <FilterSelect id={id} value={value} placeholder={t("common.all")} options={options} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}
