import type { NextResponse } from "next/server";
import type { z } from "zod";
import { fail, type ApiErrorBody } from "./json-response";

type ParsedBody<T> = { ok: true; data: T } | { ok: false; response: NextResponse<ApiErrorBody> };

/**
 * Parses and validates a JSON request body against a zod schema.
 * Requires `Content-Type: application/json`: a cross-site HTML form cannot
 * send it without a CORS preflight, which blocks login CSRF via text/plain.
 * Failures become 422 VALIDATION_FAILED with the first issue's message; a body
 * that is not an object at all gets a generic message so zod's default English
 * text never reaches the client (schemas set Vietnamese messages per field).
 */
export async function readJsonBody<S extends z.ZodType>(
  request: Request,
  schema: S,
): Promise<ParsedBody<z.infer<S>>> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    return invalid("Yêu cầu phải gửi dữ liệu dạng JSON");
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return invalid("Dữ liệu gửi lên không đọc được");
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const typeMismatch = !issue || (issue.code === "invalid_type" && issue.path.length === 0);
    return invalid(typeMismatch ? GENERIC_INVALID : issue.message);
  }
  return { ok: true, data: parsed.data };
}

const GENERIC_INVALID = "Dữ liệu không hợp lệ";

function invalid(message: string): { ok: false; response: NextResponse<ApiErrorBody> } {
  return { ok: false, response: fail(422, "VALIDATION_FAILED", message) };
}
