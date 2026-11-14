import type { Locale } from "./config";

/** Business dates stay ISO `YYYY-MM-DD` in every locale (spec E12); only numbers and instants use Intl. */
const TIME_ZONE = "Asia/Tokyo";

export function formatNumber(locale: Locale, value: number): string {
  return new Intl.NumberFormat(locale).format(value);
}

/** A timestamp (ISO string or Date) in the active locale, always in the market's time zone. */
export function formatDateTime(locale: Locale, value: string | Date): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", timeZone: TIME_ZONE }).format(
    typeof value === "string" ? new Date(value) : value,
  );
}
