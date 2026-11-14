import type { Metadata } from "next";
import Link from "next/link";
import { AccessDenied } from "@/components/access-denied";
import { MockBadge } from "@/components/mock-badge";
import { ParticipantForm } from "@/components/participants/participant-form";
import { loadPageRoles } from "@/lib/auth/load-me";
import { ACCESS, hasAnyRole } from "@/lib/auth/role-menu";

export const metadata: Metadata = { title: "Đăng ký người tham gia — Product A" };

/** SCR-participant-detail, create mode (/participants/new): ROLE-005 only (FR-601). */
export default async function NewParticipantPage() {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, ACCESS.participantsWrite)) return <AccessDenied />;

  return (
    <section aria-labelledby="new-participant-title" className="flex flex-col gap-4">
      <Link href="/participants" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        ← Danh sách người tham gia
      </Link>
      <div className="flex items-center gap-2">
        <h1 id="new-participant-title" className="text-lg font-semibold">
          Đăng ký người tham gia
        </h1>
        <MockBadge />
      </div>
      <ParticipantForm mode="create" />
    </section>
  );
}
