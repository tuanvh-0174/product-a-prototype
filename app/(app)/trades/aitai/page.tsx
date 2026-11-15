import type { Metadata } from "next";
import Link from "next/link";
import { AccessDenied } from "@/components/access-denied";
import { TradeForm } from "@/components/trades/trade-form";
import { loadPageRoles } from "@/lib/auth/load-me";
import { hasAnyRole } from "@/lib/auth/role-menu";
import { getT, pageMetadata } from "@/lib/i18n/server";
import { TRADE_ACCESS } from "@/lib/trades/trade-access";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("trades.aitaiTitle");

/** SCR-aitai-trade-entry (/trades/aitai): ROLE-003 only (FR-601); the API refuses the others with 403. */
export default async function AitaiTradePage() {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, TRADE_ACCESS.write)) return <AccessDenied />;
  const t = await getT();

  return (
    <section aria-labelledby="trade-entry-title" className="flex flex-col gap-4">
      <Link href="/trades" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        {t("trades.backToList")}
      </Link>
      <h1 id="trade-entry-title" className="text-lg font-semibold">
        {t("trades.aitaiTitle")}
      </h1>
      <TradeForm kind="相対" />
    </section>
  );
}
