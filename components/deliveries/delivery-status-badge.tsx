"use client";

import type { VariantProps } from "class-variance-authority";
import { Badge, type badgeVariants } from "@/components/ui/badge";
import type { DeliveryStatus } from "@/lib/deliveries/delivery-record";
import { useT } from "@/lib/i18n/i18n-provider";

/** 待機中 waits, 引渡し中 needs attention until done, 完了 is finished (SM-001). */
const STATUS_VARIANTS: Record<DeliveryStatus, NonNullable<VariantProps<typeof badgeVariants>["variant"]>> = {
  待機中: "secondary",
  引渡し中: "warning",
  完了: "success",
};

/** Delivery status chip (list E12, detail E02): colored, but always written out as text. */
export function DeliveryStatusBadge({ status }: { status: DeliveryStatus }) {
  const t = useT();
  return <Badge variant={STATUS_VARIANTS[status]}>{t(`enums.deliveryStatus.${status}`)}</Badge>;
}
