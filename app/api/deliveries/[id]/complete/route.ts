import { runDeliveryWrite } from "@/lib/deliveries/delivery-service";

/**
 * F005 A5 · POST /api/deliveries/{id}/complete — ROLE-004 only. No body: record_delivery_piece
 * records exactly the remaining quantity, taken under its row lock (B10), so the delivery ends 完了.
 * Day lock → 409 DAY_LOCKED; already 完了 (nothing left) → 409 INVALID_STATE; unknown id → 404.
 */
export async function POST(request: Request, context: RouteContext<"/api/deliveries/[id]/complete">) {
  return runDeliveryWrite(request, (await context.params).id, "complete");
}
