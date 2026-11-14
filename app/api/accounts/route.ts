import { isAuthApiError, type AuthError } from "@supabase/supabase-js";
import { ACCOUNT_SELECT, toAccountSummary } from "@/lib/accounts/account-record";
import { loadAccountEmails } from "@/lib/accounts/load-account-emails";
import { fail, internalError, ok } from "@/lib/api/json-response";
import { dbErrorResponse, mapDbError } from "@/lib/api/map-db-error";
import { readJsonBody } from "@/lib/api/read-json-body";
import { readQueryParams } from "@/lib/api/read-query-params";
import { requireRole } from "@/lib/auth/require-role";
import { ACCESS } from "@/lib/auth/role-menu";
import { getT } from "@/lib/i18n/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin-client";
import { accountListQuerySchema, createAccountSchema } from "@/lib/validation/account-schemas";

type AdminClient = ReturnType<typeof createSupabaseAdminClient>;

/**
 * F001 A4 · GET /api/accounts?q=&role= — ROLE-007, ROLE-009 (BR-002).
 * Profiles with their role rows (any status), sorted by display name. `q` matches part of
 * the display name or email (case-insensitive); `role` keeps accounts holding that role.
 * Both filters run in memory: the account list is a few dozen rows (no pagination, like F002 §5.2),
 * and it avoids building PostgREST `or=` filters from user input.
 */
export async function GET(request: Request) {
  const guard = await requireRole(ACCESS.accountsRead);
  if (!guard.ok) return guard.response;
  const query = await readQueryParams(request, accountListQuerySchema);
  if (!query.ok) return query.response;

  try {
    const { data, error } = await guard.session.supabase
      .from("profiles")
      .select(ACCOUNT_SELECT)
      .order("display_name");
    if (error) return dbErrorResponse("accounts/list", error);
    const emails = await loadAccountEmails(guard.session.supabase);
    if ("error" in emails) return dbErrorResponse("accounts/list emails", emails.error);

    const t = await getT();
    const term = query.data.q?.toLocaleLowerCase();
    const { role } = query.data;
    const accounts = data
      .map((row) => toAccountSummary(row, emails.emails.get(row.id) ?? "", t))
      .filter((account) => !role || account.roles.some((r) => r.code === role))
      .filter(
        (account) =>
          !term ||
          account.displayName.toLocaleLowerCase().includes(term) ||
          account.email.toLocaleLowerCase().includes(term),
      );
    return ok(accounts);
  } catch (err) {
    return internalError("accounts/list", err);
  }
}

/**
 * F001 A8 · POST /api/accounts — ROLE-007 only (BR-002). Body { email, displayName, password }.
 * INT-001: creates the login through the Supabase Auth admin API (service role, server only,
 * FR-603), then inserts the profile. That insert also needs the service role: `authenticated`
 * has no INSERT on profiles (0007). If it fails, the new auth user is deleted again so no
 * login without a profile is left behind. The new account has no role yet (US006).
 * This is the only file under app/ allowed to import the admin client (A8).
 */
export async function POST(request: Request) {
  const guard = await requireRole(ACCESS.accountsWrite);
  if (!guard.ok) return guard.response;
  const body = await readJsonBody(request, createAccountSchema);
  if (!body.ok) return body.response;
  const { email, displayName, password } = body.data;

  try {
    const admin = createSupabaseAdminClient();
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (createError) return createUserFailure(createError);

    const userId = created.user.id;
    const { error: profileError } = await admin
      .from("profiles")
      .insert({ id: userId, display_name: displayName, email });
    if (profileError) {
      await deleteOrphanUser(admin, userId);
      if (mapDbError(profileError)?.code === "CONFLICT") return fail(409, "EMAIL_TAKEN");
      return internalError("accounts/create profile", profileError);
    }

    return ok({ id: userId, email, displayName, roles: [] }, 201);
  } catch (err) {
    return internalError("accounts/create", err);
  }
}

/** Maps an Auth admin error; the password and raw Auth text are never echoed or logged. */
async function createUserFailure(error: AuthError) {
  if (isAuthApiError(error)) {
    if (error.code === "email_exists" || error.code === "user_already_exists") {
      return fail(409, "EMAIL_TAKEN");
    }
    if (error.code === "weak_password") {
      return fail(422, "VALIDATION_FAILED", { key: "apiDetails.weakPassword" });
    }
    if (error.code === "email_address_invalid") {
      return fail(422, "VALIDATION_FAILED", { key: "validation.emailInvalid" });
    }
  }
  console.error("[accounts/create] Auth admin createUser failed:", error.name, error.code ?? "", error.status ?? "");
  return fail(503, "AUTH_UNAVAILABLE", { key: "apiDetails.accountCreateFailed" });
}

/** A8 compensation. A failure here is logged with the id so the orphan can be removed by hand. */
async function deleteOrphanUser(admin: AdminClient, userId: string) {
  try {
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) console.error(`[accounts/create] could not delete orphan auth user ${userId}:`, error.name);
  } catch (err) {
    console.error(`[accounts/create] could not delete orphan auth user ${userId}`, err);
  }
}
