import { internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse } from "@/lib/api/map-db-error";
import { readJsonBody } from "@/lib/api/read-json-body";
import { readQueryParams } from "@/lib/api/read-query-params";
import { requireRole } from "@/lib/auth/require-role";
import { loadUnitDecimals } from "@/lib/lots/load-lot-masters";
import { LOT_ACCESS } from "@/lib/lots/lot-access";
import { listLots, loadLotDetail } from "@/lib/lots/lot-queries";
import type { LotCreated } from "@/lib/lots/lot-record";
import { createLotSchema, lotListQuerySchema } from "@/lib/validation/lot-schemas";

/**
 * F003 A2 · GET /api/lots?business_date=&status=&wholesaler_id=&item_id= — ROLE-001..005, 009.
 * Filters combine with AND (FR-201); no filter = every lot (the screen sends the current
 * business date by default, FR-203). Newest first, at most LIST_MAX_ROWS, each row with
 * available_qty (BR-004) and its newest appraisal. Read-only.
 */
export async function GET(request: Request) {
  const guard = await requireRole(LOT_ACCESS.read);
  if (!guard.ok) return guard.response;
  const query = await readQueryParams(request, lotListQuerySchema);
  if (!query.ok) return query.response;

  try {
    const result = await listLots(guard.session.supabase, query.data);
    if (!result.ok) return dbErrorResponse("lots/list", result.error);
    return ok(result.value);
  } catch (err) {
    return internalError("lots/list", err);
  }
}

/**
 * F003 A4 · POST /api/lots — ROLE-001 only (FR-602; create_lot re-checks it, 42501 → 403).
 * Body: wholesaler_id, shipper, item_id, package_type_id, unit, initial_qty.
 *   BR-001 qty > 0 with the unit's precision, validated here against the units master (422
 *          per field) and again inside create_lot.
 *   BR-002 no 未締め day → 409 DAY_NOT_OPEN;  BR-003 wholesaler not 卸売業者 / 有効 → 422
 *          INVALID_WHOLESALER (both decided by the RPC, which holds the day row lock).
 *   BR-004 / SM-001 the RPC inserts the lot as 受付 with available_qty = initial_qty and a new
 *          lot_code; created_by = auth.uid(), never taken from the body.
 * 201 with the new lot (A3 shape). The lot exists once the RPC returns, so a failed reload is
 * logged and answered with 201 { id, lot_code } rather than an error a retry would duplicate.
 */
export async function POST(request: Request) {
  const guard = await requireRole(LOT_ACCESS.intake);
  if (!guard.ok) return guard.response;
  const { supabase } = guard.session;

  try {
    const units = await loadUnitDecimals(supabase);
    if (!units.ok) return dbErrorResponse("lots/create units", units.error);
    const body = await readJsonBody(request, createLotSchema(units.value));
    if (!body.ok) return body.response;

    const input = body.data;
    const { data, error } = await supabase
      .rpc("create_lot", {
        p_wholesaler_id: input.wholesaler_id,
        p_shipper: input.shipper,
        p_item_id: input.item_id,
        p_package_type_id: input.package_type_id,
        p_unit: input.unit,
        p_initial_qty: input.initial_qty,
      })
      .single();
    if (error) return dbErrorResponse("lots/create", error);

    const created = data as LotCreated;
    const reloaded = await loadLotDetail(supabase, created.id);
    if (reloaded.ok && reloaded.value) return ok<LotCreated>(reloaded.value, 201);
    console.error("[lots/create reload]", reloaded.ok ? "row missing after insert" : reloaded.error);
    return ok<LotCreated>({ id: created.id, lot_code: created.lot_code }, 201);
  } catch (err) {
    return internalError("lots/create", err);
  }
}
