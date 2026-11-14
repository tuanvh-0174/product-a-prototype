import type { Translate, TranslateParams } from "./translate";
import type { MessageKey } from "./types";

/**
 * zod messages are catalog keys, so one schema serves the browser form and the API route and
 * each renders it in its own locale. A parameterised message carries its numbers inside the
 * string (`validation.nameTooLong?max=100`), so `{max}` lives only in the catalog.
 * A process-wide `z.config({ localeError })` is deliberately not used: it would race between
 * requests that have different locales.
 */

export type MessageRef = { key: MessageKey; params?: TranslateParams };

const FALLBACK_KEY: MessageKey = "validation.invalid";
const KEY_PATTERN = /^[A-Za-z]+\.[A-Za-z0-9_.-]+$/;

/** Builds a schema message from a (type-checked) key and optional params. */
export function msg(key: MessageKey, params?: TranslateParams): string {
  if (!params) return key;
  const query = new URLSearchParams(Object.entries(params).map(([name, value]) => [name, String(value)]));
  return `${key}?${query.toString()}`;
}

/** True for text shaped like a catalog key; zod's English defaults ("Invalid input: ...") are not. */
export function isMessageKey(text: string): text is MessageKey {
  return KEY_PATTERN.test(text);
}

/** Reads a message built by `msg`; anything else (zod's default text) becomes `validation.invalid`. */
export function decodeMessage(text: string): MessageRef {
  const [key = "", query] = text.split("?", 2);
  if (!isMessageKey(key)) return { key: FALLBACK_KEY };
  if (!query) return { key };
  return { key, params: Object.fromEntries(new URLSearchParams(query)) };
}

export function issueMessage(issue: { message: string }): MessageRef {
  return decodeMessage(issue.message);
}

export function translateRef(t: Translate, ref: MessageRef): string {
  return t(ref.key, ref.params);
}

/** Text of a zod issue (or any message built by `msg`) in the locale of `t`. */
export function translateIssue(t: Translate, issue: { message: string }): string {
  return translateRef(t, issueMessage(issue));
}
