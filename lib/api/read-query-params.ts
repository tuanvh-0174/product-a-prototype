import type { NextResponse } from "next/server";
import type { z } from "zod";
import { fail, type ApiErrorBody } from "./json-response";

type ParsedQuery<T> = { ok: true; data: T } | { ok: false; response: NextResponse<ApiErrorBody> };

/**
 * Validates the query string of a GET request against a zod object schema.
 * Empty parameters (`?q=`) are dropped first, so they mean "no filter"; a repeated
 * parameter keeps its first value. Failures become 422 VALIDATION_FAILED with the
 * first issue's message (schemas carry Vietnamese messages), like readJsonBody.
 */
export function readQueryParams<S extends z.ZodType>(request: Request, schema: S): ParsedQuery<z.infer<S>> {
  const params: Record<string, string> = {};
  for (const [key, value] of new URL(request.url).searchParams) {
    if (value !== "" && !(key in params)) params[key] = value;
  }

  const parsed = schema.safeParse(params);
  if (parsed.success) return { ok: true, data: parsed.data };
  const message = parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ";
  return { ok: false, response: fail(422, "VALIDATION_FAILED", message) };
}
