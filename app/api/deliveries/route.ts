import { internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse } from "@/lib/api/map-db-error";
import { readQueryParams } from "@/lib/api/read-query-params";
import { requireRole } from "@/lib/auth/require-role";
import { DELIVERY_ACCESS } from "@/lib/deliveries/delivery-access";
import { listDeliveries } from "@/lib/deliveries/delivery-queries";
import { DELIVERY_STATUS_FILTERS } from "@/lib/deliveries/delivery-record";
import { deliveryListQuerySchema } from "@/lib/validation/delivery-schemas";

/**
 * F005 A1 · GET /api/deliveries?status=waiting|in_progress|completed&date= — ROLE-003, ROLE-004,
 * ROLE-005, ROLE-009 (009 read-only). date defaults to the current business date (B1); the
 * deliveries of trades of that date, 待機中 → 引渡し中 → 完了, each with trade qty, delivered and
 * remaining (FR-002). Read-only; an empty day is 200 with no rows.
 */
export async function GET(request: Request) {
  const guard = await requireRole(DELIVERY_ACCESS.read);
  if (!guard.ok) return guard.response;
  const query = await readQueryParams(request, deliveryListQuerySchema);
  if (!query.ok) return query.response;

  const { date, status } = query.data;
  try {
    const result = await listDeliveries(guard.session.supabase, {
      date,
      status: status ? DELIVERY_STATUS_FILTERS[status] : undefined,
    });
    if (!result.ok) return dbErrorResponse("deliveries/list", result.error);
    return ok(result.value);
  } catch (err) {
    return internalError("deliveries/list", err);
  }
}
