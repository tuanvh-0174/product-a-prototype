import { internalError, ok } from "@/lib/api/json-response";
import { buildMe } from "@/lib/auth/load-me";
import { requireRole } from "@/lib/auth/require-role";
import { ROLE_CODES } from "@/lib/auth/role-menu";

/**
 * F001 A3 · GET /api/me — any signed-in user with at least one 付与 role.
 * Returns { id, displayName, email, roles[], menu[], notificationBadge } (DEC-001).
 * No 付与 role → 403 NO_ACTIVE_ROLE (FR-303), checked on every request (no JWT claim).
 */
export async function GET() {
  const guard = await requireRole(ROLE_CODES);
  if (!guard.ok) return guard.response;

  try {
    return ok(await buildMe(guard.session));
  } catch (err) {
    return internalError("api/me", err);
  }
}
