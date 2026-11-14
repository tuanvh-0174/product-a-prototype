"use client";

import { ChevronRightIcon, HouseIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { activeMenuHref } from "@/components/app-shell/active-menu-href";
import type { Me } from "@/lib/auth/load-me";
import { useT } from "@/lib/i18n/i18n-provider";

/**
 * Home › section. The section is the menu entry the pathname belongs to (the same match as the
 * sidebar), a link when the page is deeper than it. The page's own <h1> is the leaf.
 */
export function TopbarBreadcrumb({ menu }: { menu: Me["menu"] }) {
  const t = useT();
  const pathname = usePathname();
  const href = activeMenuHref(pathname, menu.map((item) => item.href));
  const section = menu.find((item) => item.href === href);
  const homeLabel = t("nav.home");

  return (
    <nav aria-label={t("shell.breadcrumb")} className="min-w-0 flex-1">
      <ol className="flex min-w-0 items-center gap-1.5 text-sm">
        <li className="flex shrink-0 items-center">
          {pathname === "/" ? (
            <span aria-current="page" className="font-medium">
              {homeLabel}
            </span>
          ) : (
            <Link href="/" prefetch={false} aria-label={homeLabel} className="rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
              <HouseIcon className="size-4" aria-hidden />
            </Link>
          )}
        </li>
        {section && (
          <li className="flex min-w-0 items-center gap-1.5">
            <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            {pathname === section.href ? (
              <span aria-current="page" className="truncate font-medium">
                {section.label}
              </span>
            ) : (
              <Link href={section.href} prefetch={false} className="truncate rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50">
                {section.label}
              </Link>
            )}
          </li>
        )}
      </ol>
    </nav>
  );
}
