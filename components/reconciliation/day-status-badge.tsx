"use client";

import { Badge } from "@/components/ui/badge";
import { useT } from "@/lib/i18n/i18n-provider";
import type { BusinessDayStatus } from "@/lib/trades/trade-record";

/** Business-day status chip (未締め still open, 締め済み final, SM-001): colored, always written out as text. */
export function DayStatusBadge({ status }: { status: BusinessDayStatus }) {
  const t = useT();
  return <Badge variant={status === "締め済み" ? "success" : "warning"}>{t(`enums.dayStatus.${status}`)}</Badge>;
}
