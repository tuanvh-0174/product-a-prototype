import { lockBusinessDay } from "@/lib/reconciliation/reconciliation-write-service";

/**
 * F006 A5 · POST /api/business-days/{date}/lock — ROLE-005 only, body `{}` (JSON). lock_business_day
 * moves a 未締め day whose latest sheet is confirmed and not stale to 締め済み; one-way (BR-005).
 * 409 DAY_LOCKED; 409 LOCK_CONDITIONS_NOT_MET { blockers }; malformed date -> 422; no such day -> 422.
 */
export async function POST(request: Request, context: RouteContext<"/api/business-days/[date]/lock">) {
  return lockBusinessDay(request, (await context.params).date);
}
