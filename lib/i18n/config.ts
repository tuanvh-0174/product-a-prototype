/**
 * Locale configuration shared by the server, the client and proxy.ts (pure, no imports).
 * The locale lives in a cookie; it is untrusted input, so every read goes through resolveLocale.
 */

export const LOCALES = ["en", "vi", "ja"] as const;
export type Locale = (typeof LOCALES)[number];

/** First visit without a cookie: always English (no Accept-Language detection). */
export const DEFAULT_LOCALE: Locale = "en";

export const LOCALE_COOKIE = "locale";
/** About one year. The cookie is not HttpOnly: the switcher sets it in the browser. */
export const LOCALE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

/** Names shown in the switcher, each in its own language. */
export const LOCALE_NAMES: Record<Locale, string> = { en: "EN", vi: "VI", ja: "日本語" };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Allow-list check: any value that is not one of LOCALES (missing, `xx`, injected text) becomes the default. */
export function resolveLocale(value: string | null | undefined): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}
