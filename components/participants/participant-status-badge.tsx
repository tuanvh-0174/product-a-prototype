import { Badge } from "@/components/ui/badge";
import type { ParticipantBasis, ParticipantStatus } from "@/lib/participants/participant-rules";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<ParticipantStatus, string> = {
  有効: "border-emerald-600/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200",
  一時停止: "border-amber-600/30 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  失効: "border-red-600/30 bg-red-50 text-red-800 dark:bg-red-950 dark:text-red-200",
};

/** Effective status label (E11 / E02): colored, but the status is always written out as text. */
export function ParticipantStatusBadge({ status }: { status: ParticipantStatus | null }) {
  if (!status) return <span className="text-muted-foreground">—</span>;
  return (
    <Badge variant="outline" className={cn(STATUS_STYLES[status])}>
      {status}
    </Badge>
  );
}

/** E10 "許可 No.xxx"; just the basis when there is no number. */
export function formatBasis(basis: ParticipantBasis, basisNo: string | null): string {
  return basisNo ? `${basis} No.${basisNo}` : basis;
}

/** E12 "yyyy-mm-dd – yyyy-mm-dd"; no end date reads "Không giới hạn". */
export function formatValidity(validFrom: string, validTo: string | null): string {
  return `${validFrom} – ${validTo ?? "Không giới hạn"}`;
}
