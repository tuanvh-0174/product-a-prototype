import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { ReconciliationSheet } from "@/components/reconciliation/reconciliation-sheet";
import { loadPageRoles } from "@/lib/auth/load-me";
import { hasAnyRole } from "@/lib/auth/role-menu";
import { getT, pageMetadata } from "@/lib/i18n/server";
import { RECONCILIATION_ACCESS } from "@/lib/reconciliation/reconciliation-access";
import { businessDateParamSchema } from "@/lib/validation/reconciliation-schemas";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("reconciliation.title");

/**
 * SCR-daily-reconciliation-sheet (/reconciliation?date=): ROLE-005 writes, ROLE-008 / ROLE-009 read
 * (FR-101). `date` comes from the business-day list link; an invalid value is ignored (current day).
 */
export default async function ReconciliationPage({ searchParams }: PageProps<"/reconciliation">) {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, RECONCILIATION_ACCESS.read)) return <AccessDenied />;
  const t = await getT();
  const requested = (await searchParams).date;
  const date = businessDateParamSchema.safeParse(requested);

  return (
    <section aria-labelledby="reconciliation-title" className="flex flex-col gap-4">
      <h1 id="reconciliation-title" className="text-lg font-semibold">
        {t("reconciliation.title")}
      </h1>
      <ReconciliationSheet initialDate={date.success ? date.data : undefined} />
    </section>
  );
}
