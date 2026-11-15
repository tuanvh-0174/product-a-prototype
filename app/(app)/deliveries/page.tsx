import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { DeliveryList } from "@/components/deliveries/delivery-list";
import { loadPageRoles } from "@/lib/auth/load-me";
import { hasAnyRole } from "@/lib/auth/role-menu";
import { DELIVERY_ACCESS } from "@/lib/deliveries/delivery-access";
import { getT, pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("nav.menu.deliveries");

/** SCR-delivery-list (/deliveries): ROLE-003, ROLE-004, ROLE-005, ROLE-009 (read-only screen). */
export default async function DeliveriesPage() {
  const roles = await loadPageRoles();
  if (!roles) return null;
  if (!hasAnyRole(roles, DELIVERY_ACCESS.read)) return <AccessDenied />;
  const t = await getT();

  return (
    <section aria-labelledby="deliveries-title" className="flex flex-col gap-4">
      <h1 id="deliveries-title" className="text-lg font-semibold">
        {t("nav.menu.deliveries")}
      </h1>
      <DeliveryList />
    </section>
  );
}
