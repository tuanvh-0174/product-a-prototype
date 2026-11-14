import { ACCOUNT_NOT_FOUND_MESSAGE, SELF_ROLE_CHANGE_MESSAGE } from "@/lib/accounts/account-record";
import { fail, internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse, mapDbError } from "@/lib/api/map-db-error";
import { readJsonBody } from "@/lib/api/read-json-body";
import { requireRole } from "@/lib/auth/require-role";
import { ACCESS, ROLE_LABELS } from "@/lib/auth/role-menu";
import { accountIdSchema, grantRoleSchema } from "@/lib/validation/account-schemas";

/**
 * F001 A6 · POST /api/accounts/{id}/roles — ROLE-007 only (BR-002). Body { roleCode }.
 * Order (tech spec A6): role check → roleCode is one of the 8 codes (FR-002, else 422)
 * → not the caller's own account (BR-004, 422) → account exists (404) → insert 付与.
 * BR-003: one row per (user, role); granting a role the account already has, even 停止,
 * hits the primary key → 409 (reactivating is A7's job). RLS repeats the 007 / not-self rule.
 */
export async function POST(request: Request, context: RouteContext<"/api/accounts/[id]/roles">) {
  const guard = await requireRole(ACCESS.accountsWrite);
  if (!guard.ok) return guard.response;
  const id = accountIdSchema.safeParse((await context.params).id);
  if (!id.success) return fail(404, "NOT_FOUND", ACCOUNT_NOT_FOUND_MESSAGE);
  const body = await readJsonBody(request, grantRoleSchema);
  if (!body.ok) return body.response;

  const { session } = guard;
  if (id.data === session.user.id.toLowerCase()) return fail(422, "SELF_ROLE_CHANGE", SELF_ROLE_CHANGE_MESSAGE);

  try {
    const { data: account, error: accountError } = await session.supabase
      .from("profiles")
      .select("id")
      .eq("id", id.data)
      .maybeSingle();
    if (accountError) return dbErrorResponse("accounts/roles/grant lookup", accountError);
    if (!account) return fail(404, "NOT_FOUND", ACCOUNT_NOT_FOUND_MESSAGE);

    const { roleCode } = body.data;
    const { data, error } = await session.supabase
      .from("user_roles")
      .insert({ user_id: id.data, role_code: roleCode, status: "付与" })
      .select("user_id, role_code, status")
      .single();
    if (error) {
      if (mapDbError(error)?.code === "CONFLICT") {
        return fail(409, "ROLE_ALREADY_GRANTED", "Tài khoản này đã có vai trò đó");
      }
      return dbErrorResponse("accounts/roles/grant", error);
    }
    return ok({ userId: data.user_id, code: roleCode, label: ROLE_LABELS[roleCode], status: data.status }, 201);
  } catch (err) {
    return internalError("accounts/roles/grant", err);
  }
}
