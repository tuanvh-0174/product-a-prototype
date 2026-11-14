"use client";

import { useCallback } from "react";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import type { MessageKey } from "@/lib/i18n/types";
import type { MessageRef } from "@/lib/i18n/zod-issue-message";
import type { ApiFailure } from "./call-api";

/**
 * What a form keeps in state instead of text: either a catalog message (a zod issue, or a
 * fixed text) or a failed API call. Text is made at render time with the current language, so
 * an error already on screen follows the language switch.
 */
export type ErrorRef = MessageRef | ApiFailure;

type ErrorText = {
  (ref: ErrorRef): string;
  (ref: ErrorRef | null | undefined): string | undefined;
};

/**
 * Text of an `ErrorRef` in the current locale.
 * API failure: the server's own message while the locale is still the one it was written in
 * (it can carry details such as "password too weak"); after a language switch the client
 * catalog's text for the `code`; a code the catalog does not know falls back to the server's
 * message, then to "unknown error". A catalog key that is missing comes back from `t` as the
 * key itself, which is how an unknown code is told apart.
 */
export function useErrorText(): ErrorText {
  const t = useT();
  const locale = useLocale();
  return useCallback(
    (ref: ErrorRef | null | undefined) => {
      if (!ref) return undefined;
      if (!("code" in ref)) return t(ref.key, ref.params);
      if (ref.message && ref.locale === locale) return ref.message;
      const key = `apiErrors.${ref.code}`;
      const known = t(key as MessageKey);
      return known !== key ? known : ref.message || t("apiErrors.UNKNOWN");
    },
    [t, locale],
  ) as ErrorText;
}
