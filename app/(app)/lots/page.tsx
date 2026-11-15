import type { Metadata } from "next";
import Link from "next/link";
import { AccessDenied } from "@/components/access-denied";
import { LotList } from "@/components/lots/lot-list";
import { buttonVariants } from "@/components/ui/button";
import { loadPageRoles } from "@/lib/auth/load-me";
import { hasAnyRole } from "@/lib/auth/role-menu";
import { getT, pageMetadata } from "@/lib/i18n/server";
import { LOT_ACCESS } from "@/lib/lots/lot-access";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("nav.menu.lots");

/** SCR-lot-list (/lots): ROLE-001..005, ROLE-009; the intake button for ROLE-001 only (DEC-002). */
export default async function LotsPage() {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, LOT_ACCESS.read)) return <AccessDenied />;
  const t = await getT();

  return (
    <section aria-labelledby="lots-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 id="lots-title" className="text-lg font-semibold">
          {t("nav.menu.lots")}
        </h1>
        {hasAnyRole(roles, LOT_ACCESS.intake) && (
          <Link href="/lots/new" className={buttonVariants({ className: "ml-auto" })}>
            {t("lots.newButton")}
          </Link>
        )}
      </div>
      <LotList />
    </section>
  );
}
