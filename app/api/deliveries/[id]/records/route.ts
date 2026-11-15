import { runDeliveryWrite } from "@/lib/deliveries/delivery-service";

/**
 * F005 A4 · POST /api/deliveries/{id}/records — ROLE-004 only (record_delivery_piece re-checks it).
 * Body { qty }. In one transaction: day lock 409 DAY_LOCKED; 完了 → 409 INVALID_STATE; qty ≤ 0 or
 * wrong precision for the unit → 422 INVALID_QTY (BR-004); more than remaining → 422
 * OVER_REMAINING (BR-001); reaching the trade qty → 完了 (BR-002), else 引渡し中.
 */
export async function POST(request: Request, context: RouteContext<"/api/deliveries/[id]/records">) {
  return runDeliveryWrite(request, (await context.params).id, "record");
}
