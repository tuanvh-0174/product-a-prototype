import type { Metadata } from "next";
import Link from "next/link";
import { AccessDenied } from "@/components/access-denied";
import { LotIntakeForm } from "@/components/lots/lot-intake-form";
import { loadPageRoles } from "@/lib/auth/load-me";
import { hasAnyRole } from "@/lib/auth/role-menu";
import { getT, pageMetadata } from "@/lib/i18n/server";
import { LOT_ACCESS } from "@/lib/lots/lot-access";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("lots.newTitle");

/** SCR-lot-intake (/lots/new): ROLE-001 only (FR-602); POST /api/lots refuses the others with 403. */
export default async function NewLotPage() {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, LOT_ACCESS.intake)) return <AccessDenied />;
  const t = await getT();

  return (
    <section aria-labelledby="new-lot-title" className="flex flex-col gap-4">
      <Link href="/lots" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        {t("lots.backToList")}
      </Link>
      <h1 id="new-lot-title" className="text-lg font-semibold">
        {t("lots.newTitle")}
      </h1>
      <LotIntakeForm />
    </section>
  );
}
