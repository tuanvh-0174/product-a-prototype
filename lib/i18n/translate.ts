import type { MessageKey, Messages } from "./types";

export type TranslateParams = Record<string, string | number>;
export type Translate = (key: MessageKey, params?: TranslateParams) => string;

/**
 * Pure and shared by server and client: looks `key` up in one locale's catalog and fills
 * `{name}` placeholders. A key missing at runtime (only possible for a key that came from
 * outside the type system) renders as the key itself, never as an error.
 */
export function createT(messages: Messages): Translate {
  return (key, params) => {
    let node: unknown = messages;
    for (const part of key.split(".")) {
      node = typeof node === "object" && node !== null ? (node as Record<string, unknown>)[part] : undefined;
    }
    if (typeof node !== "string") return key;
    if (!params) return node;
    return node.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
      Object.hasOwn(params, name) ? String(params[name]) : placeholder,
    );
  };
}
