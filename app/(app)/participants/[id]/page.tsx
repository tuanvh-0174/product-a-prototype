import type { Metadata } from "next";
import Link from "next/link";
import { AccessDenied } from "@/components/access-denied";
import { ParticipantDetailView } from "@/components/participants/participant-detail-view";
import { loadPageRoles } from "@/lib/auth/load-me";
import { ACCESS, hasAnyRole } from "@/lib/auth/role-menu";
import { getT, pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("participants.detailTitle");

/** SCR-participant-detail (/participants/{id}): ROLE-003/004/005/009; writes for ROLE-005 only. */
export default async function ParticipantDetailPage({ params }: PageProps<"/participants/[id]">) {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, ACCESS.participantsRead)) return <AccessDenied />;
  const { id } = await params;
  const t = await getT();

  return (
    <section className="flex flex-col gap-4">
      <Link href="/participants" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        {t("participants.backToList")}
      </Link>
      <ParticipantDetailView id={id} canWrite={hasAnyRole(roles, ACCESS.participantsWrite)} />
    </section>
  );
}
