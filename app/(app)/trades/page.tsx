import type { Metadata } from "next";
import Link from "next/link";
import { AccessDenied } from "@/components/access-denied";
import { TradeList } from "@/components/trades/trade-list";
import { buttonVariants } from "@/components/ui/button";
import { loadPageRoles } from "@/lib/auth/load-me";
import { hasAnyRole } from "@/lib/auth/role-menu";
import { getT, pageMetadata } from "@/lib/i18n/server";
import { TRADE_ACCESS } from "@/lib/trades/trade-access";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("nav.menu.trades");

/** SCR-trade-list (/trades): ROLE-003, ROLE-005, ROLE-009; the two entry buttons for ROLE-003 only (E07 / E08). */
export default async function TradesPage() {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, TRADE_ACCESS.read)) return <AccessDenied />;
  const t = await getT();

  return (
    <section aria-labelledby="trades-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 id="trades-title" className="text-lg font-semibold">
          {t("nav.menu.trades")}
        </h1>
        {hasAnyRole(roles, TRADE_ACCESS.write) && (
          <div className="ml-auto flex flex-wrap gap-2">
            <Link href="/trades/aitai" className={buttonVariants()}>
              {t("trades.newAitai")}
            </Link>
            <Link href="/trades/seri" className={buttonVariants({ variant: "outline" })}>
              {t("trades.newSeri")}
            </Link>
          </div>
        )}
      </div>
      <TradeList />
    </section>
  );
}
