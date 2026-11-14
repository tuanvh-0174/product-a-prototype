import type { Metadata } from "next";
import Link from "next/link";
import { AccessDenied } from "@/components/access-denied";
import { ParticipantDetailView } from "@/components/participants/participant-detail-view";
import { loadPageRoles } from "@/lib/auth/load-me";
import { ACCESS, hasAnyRole } from "@/lib/auth/role-menu";

export const metadata: Metadata = { title: "Hồ sơ người tham gia — Product A" };

/** SCR-participant-detail (/participants/{id}): ROLE-003/004/005/009; writes for ROLE-005 only. */
export default async function ParticipantDetailPage({ params }: PageProps<"/participants/[id]">) {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, ACCESS.participantsRead)) return <AccessDenied />;
  const { id } = await params;

  return (
    <section className="flex flex-col gap-4">
      <Link href="/participants" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        ← Danh sách người tham gia
      </Link>
      <ParticipantDetailView id={id} canWrite={hasAnyRole(roles, ACCESS.participantsWrite)} />
    </section>
  );
}
