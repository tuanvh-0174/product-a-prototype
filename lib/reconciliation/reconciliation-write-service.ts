import "server-only";

import { NextResponse } from "next/server";
import { fail, internalError, ok, type ApiErrorBody } from "@/lib/api/json-response";
import { APP_ERROR_CODES, dbErrorResponse, mapDbError } from "@/lib/api/map-db-error";
import { readJsonBody } from "@/lib/api/read-json-body";
import { requireRole } from "@/lib/auth/require-role";
import { getT } from "@/lib/i18n/server";
import type { MessageRef } from "@/lib/i18n/zod-issue-message";
import {
  buildReconciliationSchema,
  businessDateParamSchema,
  confirmReconciliationSchema,
  lockBusinessDaySchema,
  reconciliationIdSchema,
} from "@/lib/validation/reconciliation-schemas";
import { RECONCILIATION_ACCESS } from "./reconciliation-access";
import {
  isLockBlocker,
  type BusinessDayLocked,
  type BusinessDayStatus,
  type LockBlocker,
  type ReconciliationBuilt,
  type ReconciliationConfirmed,
} from "./reconciliation-record";

/**
 * Bodies of the three F006 write routes. Order in each: requireRole([ROLE-005]) before anything
 * else -> path / body (zod, 422) -> the RPC, which re-checks the role and owns every rule under the
 * business_days FOR UPDATE lock (migration 0017). Routes never pre-check the day, the version or
 * the blockers: a pre-check could only be stale.
 */

const SHEET_NOT_FOUND: MessageRef = { key: "reconciliation.notFound" };

/** A2 · build_reconciliation(date) -> 201 the new 暫定 version. */
export async function buildReconciliation(request: Request) {
  const guard = await requireRole(RECONCILIATION_ACCESS.write);
  if (!guard.ok) return guard.response;
  const body = await readJsonBody(request, buildReconciliationSchema);
  if (!body.ok) return body.response;

  try {
    const { data, error } = await guard.session.supabase.rpc("build_reconciliation", { p_date: body.data.date }).single();
    if (error) return dbErrorResponse("reconciliations/build", error);
    const row = data as { id: string; business_date: string; version: number; status: string; diff_count: number; created_at: string };
    return ok<ReconciliationBuilt>(
      { id: row.id, businessDate: row.business_date, version: row.version, status: row.status, diffCount: row.diff_count, createdAt: row.created_at },
      201,
    );
  } catch (err) {
    return internalError("reconciliations/build", err);
  }
}

/** A3 · confirm_reconciliation(id, note) -> 200 the confirmed sheet. Unknown or malformed id -> 404. */
export async function confirmReconciliation(request: Request, rawId: string) {
  const guard = await requireRole(RECONCILIATION_ACCESS.write);
  if (!guard.ok) return guard.response;
  const id = reconciliationIdSchema.safeParse(rawId);
  if (!id.success) return fail(404, "NOT_FOUND", SHEET_NOT_FOUND);
  const body = await readJsonBody(request, confirmReconciliationSchema);
  if (!body.ok) return body.response;

  try {
    const { data, error } = await guard.session.supabase
      .rpc("confirm_reconciliation", { p_id: id.data, p_note: body.data.note ?? null })
      .single();
    if (error) {
      if (mapDbError(error)?.code === "NOT_FOUND") return fail(404, "NOT_FOUND", SHEET_NOT_FOUND);
      return dbErrorResponse("reconciliations/confirm", error);
    }
    const row = data as { id: string; business_date: string; version: number; checked_at: string; note: string | null };
    return ok<ReconciliationConfirmed>({ id: row.id, businessDate: row.business_date, version: row.version, checkedAt: row.checked_at, note: row.note });
  } catch (err) {
    return internalError("reconciliations/confirm", err);
  }
}

/**
 * A5 · lock_business_day(date) -> 200 the locked day. LOCK_CONDITIONS_NOT_MET -> 409 with the
 * blocker codes the RPC computed under its row lock (HINT) and their catalog labels in the message.
 * The body is an empty JSON object: the JSON content type keeps a cross-site form from posting it.
 */
export async function lockBusinessDay(request: Request, rawDate: string) {
  const guard = await requireRole(RECONCILIATION_ACCESS.write);
  if (!guard.ok) return guard.response;
  const date = businessDateParamSchema.safeParse(rawDate);
  if (!date.success) return fail(422, "VALIDATION_FAILED", { key: "reconciliation.errors.dateInvalid" });
  const body = await readJsonBody(request, lockBusinessDaySchema);
  if (!body.ok) return body.response;

  try {
    const { data, error } = await guard.session.supabase.rpc("lock_business_day", { p_date: date.data }).single();
    if (error) {
      if (mapDbError(error)?.code === "LOCK_CONDITIONS_NOT_MET") return lockConditionsNotMet(blockersOf(error));
      return dbErrorResponse("business-days/lock", error);
    }
    const row = data as { business_date: string; status: BusinessDayStatus; locked_at: string };
    return ok<BusinessDayLocked>({ date: row.business_date, status: row.status, lockedAt: row.locked_at });
  } catch (err) {
    return internalError("business-days/lock", err);
  }
}

/** Blocker codes from the RPC's HINT ("NOT_CONFIRMED,RECONCILIATION_STALE"); unknown tokens dropped. */
function blockersOf(error: unknown): LockBlocker[] {
  const hint = (error as { hint?: unknown }).hint;
  return typeof hint === "string" ? hint.split(",").map((token) => token.trim()).filter(isLockBlocker) : [];
}

type LockRefusalBody = ApiErrorBody & { error: { blockers: LockBlocker[] } };

async function lockConditionsNotMet(blockers: LockBlocker[]): Promise<NextResponse<LockRefusalBody>> {
  const t = await getT();
  const reasons = blockers.map((code) => t(`reconciliation.blockers.${code}`)).join(", ");
  const message = reasons ? t("apiDetails.lockConditionsNotMet", { reasons }) : t("apiErrors.LOCK_CONDITIONS_NOT_MET");
  return NextResponse.json(
    { error: { code: "LOCK_CONDITIONS_NOT_MET", message, blockers } },
    { status: APP_ERROR_CODES.LOCK_CONDITIONS_NOT_MET.status },
  );
}
