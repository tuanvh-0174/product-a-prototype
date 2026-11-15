"use client";

import type { KeyboardEvent } from "react";
import { DELIVERY_STATUS_FILTER_KEYS, DELIVERY_STATUS_FILTERS, type DeliveryStatusFilter } from "@/lib/deliveries/delivery-record";
import { useT } from "@/lib/i18n/i18n-provider";
import { cn } from "@/lib/utils";

type Tab = DeliveryStatusFilter | "all";
const TABS: readonly Tab[] = ["all", ...DELIVERY_STATUS_FILTER_KEYS];

type Props = { value: Tab; onChange: (tab: Tab) => void };

/**
 * SCR-delivery-list R2 (E02-E05): All / 待機中 / 引渡し中 / 完了 as an ARIA tab list. Only the
 * selected tab is in the Tab order; arrow keys, Home and End move between tabs and select them.
 */
export function DeliveryStatusTabs({ value, onChange }: Props) {
  const t = useT();

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const index = TABS.indexOf(value);
    const target =
      event.key === "ArrowRight" ? TABS[(index + 1) % TABS.length]
      : event.key === "ArrowLeft" ? TABS[(index - 1 + TABS.length) % TABS.length]
      : event.key === "Home" ? TABS[0]
      : event.key === "End" ? TABS[TABS.length - 1]
      : null;
    if (!target) return;
    event.preventDefault();
    onChange(target);
    document.getElementById(`delivery-tab-${target}`)?.focus();
  }

  return (
    <div role="tablist" aria-label={t("deliveries.tabsAria")} className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
      {TABS.map((tab) => (
        <button
          key={tab}
          id={`delivery-tab-${tab}`}
          type="button"
          role="tab"
          aria-selected={tab === value}
          tabIndex={tab === value ? 0 : -1}
          onClick={() => onChange(tab)}
          onKeyDown={onKeyDown}
          className={cn(
            "rounded-md px-3 py-1.5 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            tab === value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {tab === "all" ? t("common.all") : t(`enums.deliveryStatus.${DELIVERY_STATUS_FILTERS[tab]}`)}
        </button>
      ))}
    </div>
  );
}
