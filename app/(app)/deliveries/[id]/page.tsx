import type { Metadata } from "next";
import Link from "next/link";
import { AccessDenied } from "@/components/access-denied";
import { DeliveryDetailView } from "@/components/deliveries/delivery-detail-view";
import { loadPageRoles } from "@/lib/auth/load-me";
import { hasAnyRole } from "@/lib/auth/role-menu";
import { DELIVERY_ACCESS } from "@/lib/deliveries/delivery-access";
import { getT, pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("deliveries.detailTitle");

/**
 * SCR-delivery-detail (/deliveries/{id}): ROLE-003, ROLE-004, ROLE-005, ROLE-009; the action area
 * follows the server's can_write flag (ROLE-004, open day, not 完了 — DEC-001).
 */
export default async function DeliveryDetailPage({ params }: PageProps<"/deliveries/[id]">) {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, DELIVERY_ACCESS.read)) return <AccessDenied />;
  const { id } = await params;
  const t = await getT();

  return (
    <section className="flex flex-col gap-4">
      <Link href="/deliveries" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
        {t("deliveries.backToList")}
      </Link>
      <DeliveryDetailView id={id} />
    </section>
  );
}
