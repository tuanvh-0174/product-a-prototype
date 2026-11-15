import { fail, internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse } from "@/lib/api/map-db-error";
import { requireRole } from "@/lib/auth/require-role";
import { DELIVERY_ACCESS } from "@/lib/deliveries/delivery-access";
import { loadDeliveryDetail } from "@/lib/deliveries/delivery-queries";
import { deliveryIdSchema } from "@/lib/validation/delivery-schemas";

/**
 * F005 A2 · GET /api/deliveries/{id} — ROLE-003, ROLE-004, ROLE-005, ROLE-009 (read-only).
 * The delivery, its trade / lot / buyer, the pieces oldest first (FR-301) and the DEC-001 flags
 * computed here: day_locked (the trade's business day is 締め済み) and can_write (ROLE-004, day
 * open, not 完了). Unknown or malformed id → 404.
 */
export async function GET(_request: Request, context: RouteContext<"/api/deliveries/[id]">) {
  const guard = await requireRole(DELIVERY_ACCESS.read);
  if (!guard.ok) return guard.response;
  const id = deliveryIdSchema.safeParse((await context.params).id);
  if (!id.success) return fail(404, "NOT_FOUND", { key: "deliveries.notFound" });

  try {
    const result = await loadDeliveryDetail(guard.session.supabase, id.data, guard.session.roles);
    if (!result.ok) return dbErrorResponse("deliveries/detail", result.error);
    if (!result.value) return fail(404, "NOT_FOUND", { key: "deliveries.notFound" });
    return ok(result.value);
  } catch (err) {
    return internalError("deliveries/detail", err);
  }
}
