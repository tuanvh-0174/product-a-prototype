/**
 * Client-side: extracts `error.message` from an API error body
 * (`{ error: { code, message } }`); null when the body has another shape.
 */
export function readApiErrorMessage(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return null;
  const error = (body as { error?: unknown }).error;
  if (typeof error !== "object" || error === null) return null;
  const message = (error as { message?: unknown }).message;
  return typeof message === "string" && message.length > 0 ? message : null;
}
