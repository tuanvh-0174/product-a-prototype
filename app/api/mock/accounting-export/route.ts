import { requireRole } from "@/lib/auth/require-role";
import { MOCK_ACCESS } from "@/lib/mock/mock-access";
import { SAMPLE_ACCOUNTING_CSV, SAMPLE_ACCOUNTING_CSV_FILENAME } from "@/lib/mock/sample-mock-screen-data";

/**
 * F006 A6 · GET /api/mock/accounting-export — ROLE-005 only (FR-601). Mock (BR-006): returns the
 * fixed sample CSV from lib/mock, identical on every call (FR-206). No database read or write, no
 * date filter.
 */
export async function GET() {
  const guard = await requireRole(MOCK_ACCESS.read);
  if (!guard.ok) return guard.response;
  return new Response(SAMPLE_ACCOUNTING_CSV, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${SAMPLE_ACCOUNTING_CSV_FILENAME}"`,
      "Cache-Control": "no-store",
    },
  });
}
