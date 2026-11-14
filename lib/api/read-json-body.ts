import type { NextResponse } from "next/server";
import type { z } from "zod";
import { issueMessage, type MessageRef } from "@/lib/i18n/zod-issue-message";
import { fail, type ApiErrorBody } from "./json-response";

type ParsedBody<T> = { ok: true; data: T } | { ok: false; response: NextResponse<ApiErrorBody> };

/**
 * Parses and validates a JSON request body against a zod schema.
 * Requires `Content-Type: application/json`: a cross-site HTML form cannot
 * send it without a CORS preflight, which blocks login CSRF via text/plain.
 * Failures become 422 VALIDATION_FAILED with the first issue's message, translated into the
 * request's locale (schema messages are catalog keys); a body that is not an object at all
 * gets the generic message so zod's default English text never reaches the client.
 */
export async function readJsonBody<S extends z.ZodType>(
  request: Request,
  schema: S,
): Promise<ParsedBody<z.infer<S>>> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    return invalid({ key: "apiDetails.bodyNotJson" });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return invalid({ key: "apiDetails.bodyUnreadable" });
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const typeMismatch = !issue || (issue.code === "invalid_type" && issue.path.length === 0);
    return invalid(typeMismatch ? { key: "validation.invalid" } : issueMessage(issue));
  }
  return { ok: true, data: parsed.data };
}

async function invalid(message: MessageRef): Promise<{ ok: false; response: NextResponse<ApiErrorBody> }> {
  return { ok: false, response: await fail(422, "VALIDATION_FAILED", message) };
}
