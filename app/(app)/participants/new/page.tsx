import type { Metadata } from "next";
import Link from "next/link";
import { AccessDenied } from "@/components/access-denied";
import { MockBadge } from "@/components/mock-badge";
import { ParticipantForm } from "@/components/participants/participant-form";
import { loadPageRoles } from "@/lib/auth/load-me";
import { ACCESS, hasAnyRole } from "@/lib/auth/role-menu";
import { getT, pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("participants.newTitle");

/** SCR-participant-detail, create mode (/participants/new): ROLE-005 only (FR-601). */
export default async function NewParticipantPage() {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, ACCESS.participantsWrite)) return <AccessDenied />;
  const t = await getT();

  return (
    <section aria-labelledby="new-participant-title" className="flex flex-col gap-4">
      <Link href="/participants" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        {t("participants.backToList")}
      </Link>
      <div className="flex items-center gap-2">
        <h1 id="new-participant-title" className="text-lg font-semibold">
          {t("participants.newTitle")}
        </h1>
        <MockBadge />
      </div>
      <ParticipantForm mode="create" />
    </section>
  );
}
