import { fail, internalError, ok } from "@/lib/api/json-response";
import { APP_ERROR_CODES, dbErrorResponse } from "@/lib/api/map-db-error";
import { requireRole } from "@/lib/auth/require-role";
import { resolveViewDate } from "@/lib/reconciliation/reconciliation-queries";
import { REPORT_ACCESS } from "@/lib/reports/report-access";
import type { DailyReport } from "@/lib/reports/daily-report-record";
import { reportDateSchema } from "@/lib/validation/report-schemas";

/**
 * F007 A1 · GET /api/reports/daily?date= — ROLE-005, ROLE-008, ROLE-009 only (B30). Read-only.
 * The route validates `date` (absent = current business date, B1) and passes daily_report(date)
 * through (SECURITY DEFINER, C1): the aggregation lives in SQL only. Malformed date -> 400
 * INVALID_DATE; no business_days row -> 422 NO_BUSINESS_DAY; an empty day -> 200 with zeros.
 */
export async function GET(request: Request) {
  const guard = await requireRole(REPORT_ACCESS.read);
  if (!guard.ok) return guard.response;
  const requested = new URL(request.url).searchParams.get("date") || undefined;
  if (requested !== undefined && !reportDateSchema.safeParse(requested).success) {
    return fail(APP_ERROR_CODES.INVALID_DATE.status, "INVALID_DATE");
  }

  const { supabase } = guard.session;
  try {
    const date = await resolveViewDate(supabase, requested);
    if (!date.ok) return dbErrorResponse("reports/daily", date.error);
    if (!date.value) return fail(422, "NO_BUSINESS_DAY");
    const { data, error } = await supabase.rpc("daily_report", { p_date: date.value });
    if (error) return dbErrorResponse("reports/daily", error);
    return ok(data as DailyReport);
  } catch (err) {
    return internalError("reports/daily", err);
  }
}
