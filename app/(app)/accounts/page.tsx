import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { AccountList } from "@/components/accounts/account-list";
import { loadPageRoles } from "@/lib/auth/load-me";
import { ACCESS, hasAnyRole } from "@/lib/auth/role-menu";
import { getT, pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("nav.menu.accounts");

/** SCR-AccountList (/accounts): ROLE-007 and ROLE-009 (read only, FR-405). */
export default async function AccountsPage() {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, ACCESS.accountsRead)) return <AccessDenied />;
  const t = await getT();

  return (
    <section aria-labelledby="accounts-title" className="flex flex-col gap-4">
      <h1 id="accounts-title" className="text-lg font-semibold">
        {t("nav.menu.accounts")}
      </h1>
      <AccountList canCreate={hasAnyRole(roles, ACCESS.accountsWrite)} />
    </section>
  );
}
