import type { Metadata } from "next";
import { AccountingExportDownload } from "@/components/mock/accounting-export-download";
import { MockPageShell } from "@/components/mock/mock-page-shell";
import { pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("mock.pages.accountingExport");

/** SCR-mock-screens P5 (/mock/accounting-export): download of the fixed sample CSV (A6, Mock). */
export default function MockAccountingExportPage() {
  return (
    <MockPageShell titleKey="mock.pages.accountingExport">
      <AccountingExportDownload />
    </MockPageShell>
  );
}
