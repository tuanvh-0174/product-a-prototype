import type { Metadata } from "next";
import { AdjustmentRequestForm } from "@/components/mock/adjustment-request-form";
import { MockPageShell } from "@/components/mock/mock-page-shell";
import { pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("mock.pages.adjustmentNew");

/** SCR-mock-screens P1 (/mock/adjustment-requests/new): the request form over sample trades (Mock). */
export default function MockAdjustmentRequestNewPage() {
  return (
    <MockPageShell titleKey="mock.pages.adjustmentNew">
      <AdjustmentRequestForm />
    </MockPageShell>
  );
}
