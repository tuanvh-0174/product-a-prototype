"use client";

import { Badge } from "@/components/ui/badge";
import { useT } from "@/lib/i18n/i18n-provider";
import type { Translate } from "@/lib/i18n/translate";
import type { ParticipantBasis, ParticipantStatus } from "@/lib/participants/participant-rules";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<ParticipantStatus, string> = {
  有効: "border-emerald-600/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  一時停止: "border-amber-600/30 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  失効: "border-red-600/30 bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200",
};

/**
 * Effective status label (E11 / E02): colored, but the status is always written out as text.
 * The stored value (有効 ...) is shown through its per-locale label and never compared by label.
 */
export function ParticipantStatusBadge({ status }: { status: ParticipantStatus | null }) {
  const t = useT();
  if (!status) return <span className="text-muted-foreground">—</span>;
  return (
    <Badge variant="outline" className={cn(STATUS_STYLES[status])}>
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
