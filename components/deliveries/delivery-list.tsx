"use client";

import { useState } from "react";
import { DeliveryStatusTabs } from "@/components/deliveries/delivery-status-tabs";
import { DeliveryTable } from "@/components/deliveries/delivery-table";
import { QueryStatus } from "@/components/query-status";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApiQuery } from "@/lib/api/use-api-query";
import { DELIVERY_LIST_MAX_ROWS, type DeliveryList as DeliveryListData, type DeliveryStatusFilter } from "@/lib/deliveries/delivery-record";
import { useT } from "@/lib/i18n/i18n-provider";

/**
 * SCR-delivery-list (GET /api/deliveries). The date starts empty, so the server answers for the
 * current business date and says which one (E01). Changing the date keeps the selected tab.
 */
export function DeliveryList() {
  const t = useT();
  const [date, setDate] = useState("");
  const [tab, setTab] = useState<DeliveryStatusFilter | "all">("all");
  const params = new URLSearchParams();
  if (date) params.set("date", date);
  if (tab !== "all") params.set("status", tab);
  const query = useApiQuery<DeliveryListData>(`/api/deliveries?${params.toString()}`);
  const data = query.loading || query.error ? null : query.data;
  const rows = data?.rows ?? [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="delivery-filter-date">{t("deliveries.businessDate")}</Label>
          <Input
            id="delivery-filter-date"
            type="date"
            className="w-40"
            value={date || (query.data?.business_date ?? "")}
            onChange={(event) => setDate(event.target.value)}
          />
        </div>
        <DeliveryStatusTabs value={tab} onChange={setTab} />
      </div>

      <Card>
        <CardContent className="flex flex-col gap-2">
          <QueryStatus loading={query.loading} error={query.error} isEmpty={rows.length === 0} emptyText={t("deliveries.emptyFiltered")} onRetry={query.reload} />
          {rows.length > 0 && <DeliveryTable rows={rows} />}
          {data?.truncated && <p className="text-xs text-muted-foreground">{t("deliveries.truncated", { max: DELIVERY_LIST_MAX_ROWS })}</p>}
        </CardContent>
      </Card>
    </div>
  );
}
