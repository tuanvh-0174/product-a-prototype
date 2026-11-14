import type { Metadata } from "next";
import Link from "next/link";
import { AccessDenied } from "@/components/access-denied";
import { AccountDetailView } from "@/components/accounts/account-detail-view";
import { loadPageRoles } from "@/lib/auth/load-me";
import { ACCESS, hasAnyRole } from "@/lib/auth/role-menu";

export const metadata: Metadata = { title: "Chi tiết tài khoản — Product A" };

/** SCR-AccountDetail (/accounts/{id}): ROLE-007 edits; ROLE-009 reads only (FR-405). */
export default async function AccountDetailPage({ params }: PageProps<"/accounts/[id]">) {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, ACCESS.accountsRead)) return <AccessDenied />;
  const { id } = await params;

  return (
    <section aria-labelledby="account-title" className="flex flex-col gap-4">
      <Link href="/accounts" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        ← Danh sách tài khoản
      </Link>
      <h1 id="account-title" className="text-lg font-semibold">
        Chi tiết tài khoản
      </h1>
      <AccountDetailView id={id} />
    </section>
  );
}
