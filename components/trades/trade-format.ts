import type { Locale } from "@/lib/i18n/config";
import type { Translate } from "@/lib/i18n/translate";
import type { MessageKey } from "@/lib/i18n/types";

/**
 * Display helpers of the trade screens (pure, client and server). Amounts are yen; a kg trade can
 * produce one decimal place (40.5 kg × ¥1,001), which is shown rather than rounded away.
 */
export function formatYen(locale: Locale, amount: number): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency: "JPY", maximumFractionDigits: 1 }).format(amount);
}

/** Participant type (stored value) through `enums.participantType`, falling back to the stored value. */
export function participantTypeLabel(t: Translate, type: string): string {
  const key = `enums.participantType.${type}`;
  const label = t(key as MessageKey);
  return label === key ? type : label;
}
