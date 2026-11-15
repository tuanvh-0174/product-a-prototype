import { runDeliveryWrite } from "@/lib/deliveries/delivery-service";

/**
 * F005 A3 · POST /api/deliveries/{id}/start — ROLE-004 only (start_delivery re-checks it, C2).
 * No body. 待機中 → 引渡し中 (SM-001); the trade's day 締め済み → 409 DAY_LOCKED; not 待機中
 * (already started, or someone was faster, FR-402) → 409 INVALID_STATE; unknown id → 404.
 */
export async function POST(request: Request, context: RouteContext<"/api/deliveries/[id]/start">) {
  return runDeliveryWrite(request, (await context.params).id, "start");
}
