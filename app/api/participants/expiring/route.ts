import { fail, internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse } from "@/lib/api/map-db-error";
import { readQueryParams } from "@/lib/api/read-query-params";
import { requireRole } from "@/lib/auth/require-role";
import { ACCESS } from "@/lib/auth/role-menu";
import {
  EXPIRING_COLUMNS,
  NO_OPEN_BUSINESS_DAY_MESSAGE,
  PARTICIPANT_VIEW,
  type ExpiringItem,
  type ExpiringResult,
} from "@/lib/participants/participant-record";
import { expiringQuerySchema } from "@/lib/validation/participant-schemas";

/**
 * F002 A6 · GET /api/participants/expiring?days=&includeExpired= — ROLE-003/005/009.
 * BR-006 with D = current business date (B1) and N = days (1-180, default 30, else 422):
 *   upcoming  D < valid_to ≤ D+N and stored status 有効 / 一時停止 (0 < days_left ≤ N)
 *   expired   D−N ≤ valid_to ≤ D, only when includeExpired=true    (−N ≤ days_left ≤ 0)
 * Profiles without valid_to never appear (days_left is null). Sorted by valid_to ascending.
 * days_left comes from the participants_effective view. Never returns `contact`.
 */
export async function GET(request: Request) {
  const guard = await requireRole(ACCESS.participantsExpiring);
  if (!guard.ok) return guard.response;
  const query = readQueryParams(request, expiringQuerySchema);
  if (!query.ok) return query.response;
  const { days, includeExpired } = query.data;

  try {
    const { supabase } = guard.session;
    const { data: referenceDate, error: dateError } = await supabase.rpc("current_business_date");
    if (dateError) return dbErrorResponse("participants/expiring date", dateError);
    if (typeof referenceDate !== "string") {
      return fail(409, "NO_OPEN_BUSINESS_DAY", NO_OPEN_BUSINESS_DAY_MESSAGE);
    }

    const upcomingQuery = supabase
      .from(PARTICIPANT_VIEW)
      .select(EXPIRING_COLUMNS)
      .gt("days_left", 0)
      .lte("days_left", days)
      .in("status", ["有効", "一時停止"])
      .order("valid_to")
      .order("code");
    const expiredQuery = includeExpired
      ? supabase
          .from(PARTICIPANT_VIEW)
          .select(EXPIRING_COLUMNS)
          .gte("days_left", -days)
          .lte("days_left", 0)
          .order("valid_to")
          .order("code")
      : null;

    const [upcoming, expired] = await Promise.all([upcomingQuery, expiredQuery]);
    if (upcoming.error) return dbErrorResponse("participants/expiring upcoming", upcoming.error);
    if (expired?.error) return dbErrorResponse("participants/expiring expired", expired.error);

    const result: ExpiringResult = {
      reference_date: referenceDate,
      days,
      upcoming: upcoming.data as unknown as ExpiringItem[],
      expired: (expired?.data ?? []) as unknown as ExpiringItem[],
    };
    return ok(result);
  } catch (err) {
    return internalError("participants/expiring", err);
  }
}
