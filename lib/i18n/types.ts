import type { vi } from "./messages/vi";

/**
 * `vi` defines the shape of every catalog. `en` and `ja` are typed `Messages`, so a missing
 * or an extra key is a compile error and `next build` fails (type-only import: nothing of the
 * catalogs reaches the client bundle through this file).
 */
export type Messages = typeof vi;

type Paths<T, Prefix extends string = ""> = {
  [K in keyof T & string]: T[K] extends string ? `${Prefix}${K}` : Paths<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

/** Dotted path to one message, e.g. `"accounts.title"`. */
export type MessageKey = Paths<Messages>;

/** Every `error.code` the API can return: a code without a message in all 3 locales does not compile. */
export type ApiErrorCode = keyof Messages["apiErrors"];
