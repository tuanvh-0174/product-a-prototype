import type { Metadata } from "next";
import Link from "next/link";
import { AccessDenied } from "@/components/access-denied";
import { LotDetailView } from "@/components/lots/lot-detail-view";
import { loadPageRoles } from "@/lib/auth/load-me";
import { hasAnyRole } from "@/lib/auth/role-menu";
import { getT, pageMetadata } from "@/lib/i18n/server";
import { LOT_ACCESS } from "@/lib/lots/lot-access";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("lots.detailTitle");

/** SCR-lot-detail (/lots/{id}): ROLE-001..005, ROLE-009; the appraisal button for ROLE-002 (DEC-001). */
export default async function LotDetailPage({ params }: PageProps<"/lots/[id]">) {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, LOT_ACCESS.read)) return <AccessDenied />;
  const { id } = await params;
  const t = await getT();

  return (
    <section className="flex flex-col gap-4">
      <Link href="/lots" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        {t("lots.backToList")}
      </Link>
      <LotDetailView id={id} canAppraise={hasAnyRole(roles, LOT_ACCESS.appraise)} />
    </section>
  );
}
