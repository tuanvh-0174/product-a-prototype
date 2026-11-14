import "server-only";

import type { Metadata } from "next";
import { cookies } from "next/headers";
import { cache } from "react";
import { LOCALE_COOKIE, resolveLocale, type Locale } from "./config";
import { MESSAGES } from "./messages";
import { createT, type Translate } from "./translate";
import type { MessageKey } from "./types";

/** Locale of the current request, read once per request. The cookie is validated by resolveLocale. */
export const getLocale = cache(async (): Promise<Locale> => {
  const cookieStore = await cookies();
  return resolveLocale(cookieStore.get(LOCALE_COOKIE)?.value);
});

/** Translator for server components and route handlers. */
export async function getT(): Promise<Translate> {
  return createT(MESSAGES[await getLocale()]);
}

/** `generateMetadata` helper: the page title is one catalog message (the root layout adds the app name). */
export async function pageMetadata(titleKey: MessageKey): Promise<Metadata> {
  const t = await getT();
  return { title: t(titleKey) };
}
