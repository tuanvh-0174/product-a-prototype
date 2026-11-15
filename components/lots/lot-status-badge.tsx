"use client";

import type { VariantProps } from "class-variance-authority";
import { Badge, type badgeVariants } from "@/components/ui/badge";
import { useT } from "@/lib/i18n/i18n-provider";
import type { LotStatus } from "@/lib/lots/lot-record";

/** 受付 waits for appraisal, 下見済 is tradeable, 確定 is sold out (SM-001). */
const STATUS_VARIANTS: Record<LotStatus, NonNullable<VariantProps<typeof badgeVariants>["variant"]>> = {
  受付: "warning",
  下見済: "success",
  確定: "secondary",
};

/** Lot status chip (E09 list, E02 detail): colored, but always written out as text. */
export function LotStatusBadge({ status }: { status: LotStatus }) {
  const t = useT();
  return <Badge variant={STATUS_VARIANTS[status]}>{t(`enums.lotStatus.${status}`)}</Badge>;
}
