import type { Locale } from "@/lib/i18n/config";
import type { Translate } from "@/lib/i18n/translate";
import type { MessageKey } from "@/lib/i18n/types";

/**
 * Display helpers of the lot screens (pure, client and server). Quantities keep the unit's
 * precision (case "12", kg "40.5" / "85.0", E07 / E08); the unit code is shown through
 * `enums.unit`, falling back to the stored code for a unit the catalog does not know.
 */

export function unitLabel(t: Translate, code: string): string {
  const key = `enums.unit.${code}`;
  const label = t(key as MessageKey);
  return label === key ? code : label;
}

export function formatQty(locale: Locale, value: number, decimalPlaces: number): string {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: decimalPlaces,
    maximumFractionDigits: decimalPlaces,
  }).format(value);
}

/** "40.5 kg", "120 thùng". */
export function formatQtyWithUnit(t: Translate, locale: Locale, value: number, decimalPlaces: number, unit: string): string {
  return `${formatQty(locale, value, decimalPlaces)} ${unitLabel(t, unit)}`;
}
