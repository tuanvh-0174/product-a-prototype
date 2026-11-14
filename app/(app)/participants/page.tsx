import type { Metadata } from "next";
import Link from "next/link";
import { AccessDenied } from "@/components/access-denied";
import { MockBadge } from "@/components/mock-badge";
import { ParticipantList } from "@/components/participants/participant-list";
import { buttonVariants } from "@/components/ui/button";
import { loadPageRoles } from "@/lib/auth/load-me";
import { ACCESS, hasAnyRole } from "@/lib/auth/role-menu";
import { getT, pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("nav.menu.participants");

/** SCR-participant-list (/participants): ROLE-003/004/005/009; the register button for ROLE-005 only (FR-202). */
export default async function ParticipantsPage() {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, ACCESS.participantsRead)) return <AccessDenied />;
  const t = await getT();

  return (
    <section aria-labelledby="participants-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 id="participants-title" className="text-lg font-semibold">
          {t("nav.menu.participants")}
        </h1>
        <MockBadge />
        {hasAnyRole(roles, ACCESS.participantsWrite) && (
          <Link href="/participants/new" className={buttonVariants({ className: "ml-auto" })}>
            {t("participants.newButton")}
          </Link>
        )}
      </div>
      <ParticipantList />
    </section>
  );
}
