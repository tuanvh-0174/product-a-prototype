import type { Metadata } from "next";
import Link from "next/link";
import { AdjustmentRequestTable } from "@/components/mock/adjustment-request-table";
import { MockPageShell } from "@/components/mock/mock-page-shell";
import { buttonVariants } from "@/components/ui/button";
import { getT, pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("mock.pages.adjustments");

/** SCR-mock-screens P2 (/mock/adjustment-requests): sample requests, approve / reject (Mock). */
export default async function MockAdjustmentRequestsPage() {
  const t = await getT();
  return (
    <MockPageShell
      titleKey="mock.pages.adjustments"
      action={
        <Link href="/mock/adjustment-requests/new" className={buttonVariants({ variant: "outline" })}>
          {t("mock.adjustment.newLink")}
        </Link>
      }
    >
      <AdjustmentRequestTable />
    </MockPageShell>
  );
}
