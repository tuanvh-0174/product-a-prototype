import type { Metadata } from "next";
import Link from "next/link";
import { AccessDenied } from "@/components/access-denied";
import { MockBadge } from "@/components/mock-badge";
import { ParticipantList } from "@/components/participants/participant-list";
import { buttonVariants } from "@/components/ui/button";
import { loadPageRoles } from "@/lib/auth/load-me";
import { ACCESS, hasAnyRole } from "@/lib/auth/role-menu";

export const metadata: Metadata = { title: "Người tham gia — Product A" };

/** SCR-participant-list (/participants): ROLE-003/004/005/009; "Đăng ký mới" for ROLE-005 only (FR-202). */
export default async function ParticipantsPage() {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, ACCESS.participantsRead)) return <AccessDenied />;

  return (
    <section aria-labelledby="participants-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 id="participants-title" className="text-lg font-semibold">
          Người tham gia
        </h1>
        <MockBadge />
        {hasAnyRole(roles, ACCESS.participantsWrite) && (
          <Link href="/participants/new" className={buttonVariants({ className: "ml-auto" })}>
            Đăng ký mới
          </Link>
        )}
      </div>
      <ParticipantList />
    </section>
  );
}
