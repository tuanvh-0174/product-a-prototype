import { confirmReconciliation } from "@/lib/reconciliation/reconciliation-write-service";

/**
 * F006 A3 · POST /api/reconciliations/{id}/confirm { note? } — ROLE-005 only. confirm_reconciliation
 * records 確認者 / time / note on the latest, unconfirmed, not stale version. 409 DAY_LOCKED /
 * NOT_LATEST_VERSION / INVALID_STATE / RECONCILIATION_STALE; 422 NOTE_REQUIRED; unknown id -> 404.
 */
export async function POST(request: Request, context: RouteContext<"/api/reconciliations/[id]/confirm">) {
  return confirmReconciliation(request, (await context.params).id);
}
