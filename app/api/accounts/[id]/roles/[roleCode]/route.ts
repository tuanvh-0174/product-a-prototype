import { SELF_ROLE_CHANGE_MESSAGE } from "@/lib/accounts/account-record";
import { fail, internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse } from "@/lib/api/map-db-error";
import { readJsonBody } from "@/lib/api/read-json-body";
import { requireRole } from "@/lib/auth/require-role";
import { ACCESS, isRoleCode, ROLE_LABELS } from "@/lib/auth/role-menu";
import { accountIdSchema, roleStatusSchema } from "@/lib/validation/account-schemas";

const ROLE_NOT_FOUND_MESSAGE = "Tài khoản không có vai trò này";
const SAME_STATUS_MESSAGE = "Vai trò đã ở trạng thái này";

/**
 * F001 A7 · PATCH /api/accounts/{id}/roles/{roleCode} — ROLE-007 only (BR-002).
 * Body { status: 停止 | 付与 }: suspend or reactivate one role row (SM-001, FR-404/407).
 * BR-004: own account → 422. Missing row → 404. Already in that status → 409.
 * The update is conditional on the status just read, so two admins racing on the same
 * row cannot both "win": the loser gets 409. Takes effect on the target user's next
 * request, because requireRole and RLS read user_roles every time (no JWT claim).
 */
export async function PATCH(request: Request, context: RouteContext<"/api/accounts/[id]/roles/[roleCode]">) {
  const guard = await requireRole(ACCESS.accountsWrite);
  if (!guard.ok) return guard.response;
  const params = await context.params;
  const id = accountIdSchema.safeParse(params.id);
  if (!id.success || !isRoleCode(params.roleCode)) return fail(404, "NOT_FOUND", ROLE_NOT_FOUND_MESSAGE);
  const roleCode = params.roleCode;
  const body = await readJsonBody(request, roleStatusSchema);
  if (!body.ok) return body.response;

  const { session } = guard;
  if (id.data === session.user.id.toLowerCase()) return fail(422, "SELF_ROLE_CHANGE", SELF_ROLE_CHANGE_MESSAGE);

  try {
    const { data: current, error: readError } = await session.supabase
      .from("user_roles")
      .select("status")
      .eq("user_id", id.data)
      .eq("role_code", roleCode)
      .maybeSingle();
    if (readError) return dbErrorResponse("accounts/roles/status lookup", readError);
    if (!current) return fail(404, "NOT_FOUND", ROLE_NOT_FOUND_MESSAGE);

    const nextStatus = body.data.status;
    if (current.status === nextStatus) return fail(409, "ROLE_STATUS_UNCHANGED", SAME_STATUS_MESSAGE);

    const { data, error } = await session.supabase
      .from("user_roles")
      .update({ status: nextStatus })
      .eq("user_id", id.data)
      .eq("role_code", roleCode)
      .eq("status", current.status)
      .select("user_id, status")
      .maybeSingle();
    if (error) return dbErrorResponse("accounts/roles/status", error);
    // No row: another admin changed it in between, so it is already in nextStatus.
    if (!data) return fail(409, "ROLE_STATUS_UNCHANGED", SAME_STATUS_MESSAGE);
    return ok({ userId: data.user_id, code: roleCode, label: ROLE_LABELS[roleCode], status: data.status });
  } catch (err) {
    return internalError("accounts/roles/status", err);
  }
}
