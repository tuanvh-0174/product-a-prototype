import type { Metadata } from "next";
import { IncentiveResults } from "@/components/mock/incentive-results";
import { MockPageShell } from "@/components/mock/mock-page-shell";
import { pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("mock.pages.incentive");

/** SCR-mock-screens P3 (/mock/incentive): 完納奨励金 sample results per period (Mock). */
export default function MockIncentivePage() {
  return (
    <MockPageShell titleKey="mock.pages.incentive">
      <IncentiveResults />
    </MockPageShell>
  );
}
