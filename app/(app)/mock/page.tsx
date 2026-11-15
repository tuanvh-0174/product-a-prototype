import type { Metadata } from "next";
import Link from "next/link";
import { MockPageShell } from "@/components/mock/mock-page-shell";
import { getT, pageMetadata } from "@/lib/i18n/server";
import type { MessageKey } from "@/lib/i18n/types";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("nav.menu.mock");

const PAGES: { href: string; titleKey: MessageKey }[] = [
  { href: "/mock/adjustment-requests/new", titleKey: "mock.pages.adjustmentNew" },
  { href: "/mock/adjustment-requests", titleKey: "mock.pages.adjustments" },
  { href: "/mock/incentive", titleKey: "mock.pages.incentive" },
  { href: "/mock/accounting-export", titleKey: "mock.pages.accountingExport" },
];

/** /mock — the menu entry of ROLE-005 (ROLE_MENU "/mock"): links to the CAP-03 mock pages. */
export default async function MockIndexPage() {
  const t = await getT();
  return (
    <MockPageShell titleKey="nav.menu.mock">
      <p className="text-sm">{t("mock.indexIntro")}</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {PAGES.map((page) => (
          <li key={page.href}>
            <Link
              href={page.href}
              className="flex h-full flex-col gap-1 rounded-xl p-4 ring-1 ring-foreground/10 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <span className="font-medium">{t(page.titleKey)}</span>
              <span className="text-xs text-muted-foreground">{page.href}</span>
            </Link>
          </li>
        ))}
      </ul>
    </MockPageShell>
  );
}
