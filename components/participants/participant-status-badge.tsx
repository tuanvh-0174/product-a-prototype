"use client";

import { Badge, type badgeVariants } from "@/components/ui/badge";
import { useT } from "@/lib/i18n/i18n-provider";
import type { Translate } from "@/lib/i18n/translate";
import type { ParticipantBasis, ParticipantStatus } from "@/lib/participants/participant-rules";
import type { VariantProps } from "class-variance-authority";

const STATUS_VARIANTS: Record<ParticipantStatus, NonNullable<VariantProps<typeof badgeVariants>["variant"]>> = {
  有効: "success",
  一時停止: "warning",
  失効: "destructive",
};

/**
 * Effective status label (E11 / E02): colored, but the status is always written out as text.
 * The stored value (有効 ...) is shown through its per-locale label and never compared by label.
 */
export function ParticipantStatusBadge({ status }: { status: ParticipantStatus | null }) {
  const t = useT();
  if (!status) return <span className="text-muted-foreground">—</span>;
  return (
    <Badge variant={STATUS_VARIANTS[status]}>
      {t(`enums.participantStatus.${status}`)}
    </Badge>
  );
}

/** E10 "<basis> No.xxx"; just the basis label when there is no number. */
export function formatBasis(t: Translate, basis: ParticipantBasis, basisNo: string | null): string {
  const label = t(`enums.participantBasis.${basis}`);
  return basisNo ? `${label} No.${basisNo}` : label;
}

/** E12 "yyyy-mm-dd – yyyy-mm-dd" (ISO dates in every locale); no end date reads "unlimited". */
export function formatValidity(t: Translate, validFrom: string, validTo: string | null): string {
  return `${validFrom} – ${validTo ?? t("participants.unlimited")}`;
}
