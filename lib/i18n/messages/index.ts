import type { Locale } from "../config";
import type { Messages } from "../types";
import { en } from "./en";
import { ja } from "./ja";
import { vi } from "./vi";

/**
 * All three catalogs. Import this from server code only (route handlers, server components,
 * proxy.ts): client components get just the active locale's catalog through I18nProvider.
 */
export const MESSAGES: Record<Locale, Messages> = { en, vi, ja };
