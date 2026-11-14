/**
 * Creates the 8 LAB-2 demo accounts (one per role ROLE-001..005, 007..009) through the
 * Supabase Auth admin API, then upserts their `profiles` and `user_roles` (付与) rows.
 * Idempotent by email: existing users are reused and their password is never changed
 * (demo passwords must stay valid until LAB-6). Re-running restores the demo
 * display names and re-activates a suspended demo role.
 *
 * Run:   npm run seed:users          (loads .env.local when present)
 * Needs: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DEMO_PASSWORD
 * Order: migrations → this script → supabase/seed.sql
 *
 * Runs on plain Node (built-in type stripping), so it uses erasable TypeScript only.
 * It must not import lib/supabase/admin-client.ts: `server-only` throws outside Next.
 * Users are never inserted into auth.users with SQL — only through the admin API.
 */
import { createClient } from "@supabase/supabase-js";
import type { User } from "@supabase/supabase-js";

type DemoAccount = { roleCode: string; email: string; displayName: string };
type SeedEnv = { url: string; serviceRoleKey: string; password: string };
type AdminClient = ReturnType<typeof createAdminClient>;

const DEMO_ACCOUNTS: readonly DemoAccount[] = [
  { roleCode: "ROLE-001", email: "role001@demo.local", displayName: "受付担当 デモ" },
  { roleCode: "ROLE-002", email: "role002@demo.local", displayName: "評価担当 デモ" },
  { roleCode: "ROLE-003", email: "role003@demo.local", displayName: "取引担当 デモ" },
  { roleCode: "ROLE-004", email: "role004@demo.local", displayName: "引渡し担当 デモ" },
  { roleCode: "ROLE-005", email: "role005@demo.local", displayName: "照合事務局 デモ" },
  { roleCode: "ROLE-007", email: "role007@demo.local", displayName: "システム管理者 デモ" },
  { roleCode: "ROLE-008", email: "role008@demo.local", displayName: "市場管理者 デモ" },
  { roleCode: "ROLE-009", email: "role009@demo.local", displayName: "内部監査 デモ" },
];

/** Same minimum as account creation (F001 A8). */
const MIN_PASSWORD_LENGTH = 8;
const LIST_USERS_PAGE_SIZE = 1000;

/** Reads and checks the environment; throws one message naming every missing value. */
function readSeedEnv(): SeedEnv {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ?? "";
  const password = process.env.DEMO_PASSWORD ?? "";

  const missing = [
    ["NEXT_PUBLIC_SUPABASE_URL", url],
    ["SUPABASE_SERVICE_ROLE_KEY", serviceRoleKey],
    ["DEMO_PASSWORD", password],
  ]
    .filter(([, value]) => value === "")
    .map(([name]) => name);
  if (missing.length > 0) {
    throw new Error(`Missing ${missing.join(", ")}. Set them in .env.local (see .env.example).`);
  }
  if (!URL.canParse(url)) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is not a valid URL.");
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(`DEMO_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  }
  return { url, serviceRoleKey, password };
}

function createAdminClient(env: SeedEnv) {
  return createClient(env.url, env.serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/** All auth users keyed by lower-cased email (paged admin listing). */
async function listUsersByEmail(admin: AdminClient): Promise<Map<string, User>> {
  const users = new Map<string, User>();
  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: LIST_USERS_PAGE_SIZE });
    if (error) throw new Error(`Listing auth users failed: ${error.message}`);
    for (const user of data.users) {
      if (user.email) users.set(user.email.toLowerCase(), user);
    }
    if (data.users.length < LIST_USERS_PAGE_SIZE) return users;
  }
}

/** Returns the auth user id for the account, creating the user when it does not exist. */
async function ensureAuthUser(
  admin: AdminClient,
  existing: Map<string, User>,
  account: DemoAccount,
  password: string,
): Promise<{ id: string; created: boolean }> {
  const found = existing.get(account.email);
  if (found) return { id: found.id, created: false };

  const { data, error } = await admin.auth.admin.createUser({
    email: account.email,
    password,
    email_confirm: true,
  });
  if (error || !data.user) {
    throw new Error(`Creating ${account.email} failed: ${error?.message ?? "no user returned"}`);
  }
  return { id: data.user.id, created: true };
}

async function upsertProfileAndRole(admin: AdminClient, userId: string, account: DemoAccount) {
  const { error: profileError } = await admin
    .from("profiles")
    .upsert(
      { id: userId, display_name: account.displayName, email: account.email, status: "active" },
      { onConflict: "id" },
    );
  if (profileError) throw new Error(`Upserting profile of ${account.email} failed: ${profileError.message}`);

  const { error: roleError } = await admin
    .from("user_roles")
    .upsert(
      { user_id: userId, role_code: account.roleCode, status: "付与" },
      { onConflict: "user_id,role_code" },
    );
  if (roleError) throw new Error(`Upserting ${account.roleCode} for ${account.email} failed: ${roleError.message}`);
}

async function main() {
  const env = readSeedEnv();
  const admin = createAdminClient(env);
  const existing = await listUsersByEmail(admin);

  for (const account of DEMO_ACCOUNTS) {
    const user = await ensureAuthUser(admin, existing, account, env.password);
    await upsertProfileAndRole(admin, user.id, account);
    const state = user.created ? "created" : "already existed, password unchanged";
    console.log(`${account.roleCode}  ${account.email}  ${state}`);
  }
  console.log(`Done: ${DEMO_ACCOUNTS.length} demo accounts ready. Next: run supabase/seed.sql.`);
}

main().catch((err: unknown) => {
  console.error(`[seed:users] ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
});
