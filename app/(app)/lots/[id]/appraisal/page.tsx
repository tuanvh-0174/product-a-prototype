import type { Metadata } from "next";
import Link from "next/link";
import { AccessDenied } from "@/components/access-denied";
import { AppraisalForm } from "@/components/lots/appraisal-form";
import { loadPageRoles } from "@/lib/auth/load-me";
import { hasAnyRole } from "@/lib/auth/role-menu";
import { getT, pageMetadata } from "@/lib/i18n/server";
import { LOT_ACCESS } from "@/lib/lots/lot-access";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("lots.appraisalTitle");

/** SCR-lot-appraisal (/lots/{id}/appraisal): ROLE-002 only (FR-602); the API refuses the others with 403. */
export default async function LotAppraisalPage({ params }: PageProps<"/lots/[id]/appraisal">) {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, LOT_ACCESS.appraise)) return <AccessDenied />;
  const { id } = await params;
  const t = await getT();

  return (
    <section aria-labelledby="appraisal-title" className="flex flex-col gap-4">
      <Link href={`/lots/${id}`} className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        {t("lots.backToDetail")}
      </Link>
      <h1 id="appraisal-title" className="text-lg font-semibold">
        {t("lots.appraisalTitle")}
      </h1>
      <AppraisalForm id={id} />
    </section>
  );
}
