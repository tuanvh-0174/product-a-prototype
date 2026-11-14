import { ACCOUNT_SELECT, toAccountDetail } from "@/lib/accounts/account-record";
import { loadAccountEmails } from "@/lib/accounts/load-account-emails";
import { fail, internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse } from "@/lib/api/map-db-error";
import { readJsonBody } from "@/lib/api/read-json-body";
import { requireRole, type AuthorizedSession } from "@/lib/auth/require-role";
import { ACCESS, hasAnyRole } from "@/lib/auth/role-menu";
import { getT } from "@/lib/i18n/server";
import { accountIdSchema, updateAccountSchema } from "@/lib/validation/account-schemas";

/**
 * F001 A5 · GET /api/accounts/{id} — ROLE-007, ROLE-009 (BR-002).
 * Profile + role rows (付与 / 停止) + `canEdit` (caller is ROLE-007, FR-405) and `isSelf` (BR-004).
 */
export async function GET(_request: Request, context: RouteContext<"/api/accounts/[id]">) {
  const guard = await requireRole(ACCESS.accountsRead);
  if (!guard.ok) return guard.response;
  const id = accountIdSchema.safeParse((await context.params).id);
  if (!id.success) return notFound();

  try {
    const { data, error } = await guard.session.supabase
      .from("profiles")
      .select(ACCOUNT_SELECT)
      .eq("id", id.data)
      .maybeSingle();
    if (error) return dbErrorResponse("accounts/detail", error);
    if (!data) return notFound();
    const emails = await loadAccountEmails(guard.session.supabase, [data.id]);
    if ("error" in emails) return dbErrorResponse("accounts/detail emails", emails.error);
    const t = await getT();
    return ok(toAccountDetail(data, emails.emails.get(data.id) ?? "", callerOf(guard.session), t));
  } catch (err) {
    return internalError("accounts/detail", err);
  }
}

/**
 * F001 A9 · PATCH /api/accounts/{id} — ROLE-007 only. Body { displayName }.
 * Only profiles.display_name changes (column grant in 0007; email is not editable).
 */
export async function PATCH(request: Request, context: RouteContext<"/api/accounts/[id]">) {
  const guard = await requireRole(ACCESS.accountsWrite);
  if (!guard.ok) return guard.response;
  const id = accountIdSchema.safeParse((await context.params).id);
  if (!id.success) return notFound();
  const body = await readJsonBody(request, updateAccountSchema);
  if (!body.ok) return body.response;

  try {
    const { data, error } = await guard.session.supabase
      .from("profiles")
      .update({ display_name: body.data.displayName })
      .eq("id", id.data)
      .select(ACCOUNT_SELECT)
      .maybeSingle();
    if (error) return dbErrorResponse("accounts/update", error);
    if (!data) return notFound();
    const emails = await loadAccountEmails(guard.session.supabase, [data.id]);
    if ("error" in emails) return dbErrorResponse("accounts/update emails", emails.error);
    const t = await getT();
    return ok(toAccountDetail(data, emails.emails.get(data.id) ?? "", callerOf(guard.session), t));
  } catch (err) {
    return internalError("accounts/update", err);
  }
}

function callerOf(session: AuthorizedSession) {
  return { id: session.user.id, canEdit: hasAnyRole(session.roles, ACCESS.accountsWrite) };
}

function notFound() {
  return fail(404, "NOT_FOUND", { key: "apiDetails.accountNotFound" });
}
