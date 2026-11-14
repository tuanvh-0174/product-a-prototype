import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { MockBadge } from "@/components/mock-badge";
import { ExpiringList } from "@/components/participants/expiring-list";
import { loadPageRoles } from "@/lib/auth/load-me";
import { ACCESS, hasAnyRole } from "@/lib/auth/role-menu";
import { getT, pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("nav.menu.expiring");

/** SCR-expiry-warning (/participants/expiring): ROLE-003/005/009 (A6). */
export default async function ExpiringParticipantsPage() {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, ACCESS.participantsExpiring)) return <AccessDenied />;
  const t = await getT();

  return (
    <section aria-labelledby="expiring-title" className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <h1 id="expiring-title" className="text-lg font-semibold">
          {t("nav.menu.expiring")}
        </h1>
        <MockBadge />
      </div>
      <ExpiringList />
    </section>
  );
}
