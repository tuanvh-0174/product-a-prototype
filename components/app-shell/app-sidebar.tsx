"use client";

import { ChevronRightIcon, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { activeMenuHref } from "@/components/app-shell/active-menu-href";
import { ProductMark } from "@/components/app-shell/product-mark";
import { GROUP_LABEL_KEY, HOME_ENTRY, NAV_CONFIG, type NavGroup } from "@/components/app-shell/sidebar-nav-config";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";
import type { Me } from "@/lib/auth/load-me";
import { useT } from "@/lib/i18n/i18n-provider";

type NavItem = { href: string; label: string; icon: LucideIcon };

const GROUP_LABEL_CLASS = "uppercase tracking-wide";

/**
 * Left navigation. The items come only from `menu` (server, `menuForRoles`): this component
 * groups and decorates them, it never decides who may see what. Links skip prefetch because
 * every page here is dynamic (a prefetch only warms a loading shell, and routes of later phases do not exist yet).
 */
export function AppSidebar({ menu }: { menu: Me["menu"] }) {
  const t = useT();
  const pathname = usePathname();
  const { state } = useSidebar();

  const home: NavItem = { href: HOME_ENTRY.href, label: t("nav.home"), icon: HOME_ENTRY.icon };
  const groups: Record<NavGroup, NavItem[]> = { main: [home], closing: [], admin: [] };
  for (const { href, label } of menu) groups[NAV_CONFIG[href].group].push({ href, label, icon: NAV_CONFIG[href].icon });

  const activeHref = activeMenuHref(pathname, [HOME_ENTRY.href, ...menu.map((item) => item.href)]);
  const items = (list: NavItem[]) => <NavItems list={list} activeHref={activeHref} />;

  return (
    <Sidebar collapsible="icon" mobileTitle={t("shell.navigation")} mobileDescription={t("shell.navigationDescription")}>
      <SidebarHeader className="h-14 justify-center border-b border-sidebar-border px-3">
        <Link href="/" prefetch={false} className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring">
          <ProductMark
            name={t("common.appName")}
            tagline={t("shell.tagline")}
            textClassName="group-data-[collapsible=icon]:hidden"
          />
        </Link>
      </SidebarHeader>
      <nav aria-label={t("shell.navigation")} className="flex min-h-0 flex-1 flex-col">
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel className={GROUP_LABEL_CLASS}>{t(GROUP_LABEL_KEY.main)}</SidebarGroupLabel>
            <SidebarGroupContent>{items(groups.main)}</SidebarGroupContent>
          </SidebarGroup>
          {groups.closing.length > 0 && (
            <ClosingGroup label={t(GROUP_LABEL_KEY.closing)} collapsed={state === "collapsed"}>
              {items(groups.closing)}
            </ClosingGroup>
          )}
        </SidebarContent>
        {groups.admin.length > 0 && (
          <>
            <SidebarSeparator className="m-0" />
            <SidebarFooter className="p-0">
              <SidebarGroup>
                <SidebarGroupLabel className={GROUP_LABEL_CLASS}>{t(GROUP_LABEL_KEY.admin)}</SidebarGroupLabel>
                <SidebarGroupContent>{items(groups.admin)}</SidebarGroupContent>
              </SidebarGroup>
            </SidebarFooter>
          </>
        )}
      </nav>
    </Sidebar>
  );
}

/** Collapsible group; in icon mode it is forced open (its label and chevron are hidden there). */
function ClosingGroup({ label, collapsed, children }: { label: string; collapsed: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <Collapsible open={open || collapsed} onOpenChange={setOpen}>
      <SidebarGroup>
        <SidebarGroupLabel
          className={`group/closing w-full cursor-pointer justify-between hover:text-sidebar-foreground group-data-[collapsible=icon]:hidden ${GROUP_LABEL_CLASS}`}
          render={<CollapsibleTrigger />}
        >
          {label}
          <ChevronRightIcon className="transition-transform group-data-panel-open/closing:rotate-90" aria-hidden />
        </SidebarGroupLabel>
        <CollapsibleContent>
          <SidebarGroupContent>{children}</SidebarGroupContent>
        </CollapsibleContent>
      </SidebarGroup>
    </Collapsible>
  );
}

function NavItems({ list, activeHref }: { list: NavItem[]; activeHref: string | null }) {
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenu>
      {list.map(({ href, label, icon: Icon }) => {
        const active = href === activeHref;
        return (
          <SidebarMenuItem key={href}>
            <SidebarMenuButton
              isActive={active}
              tooltip={label}
              render={
                <Link
                  href={href}
                  prefetch={false}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setOpenMobile(false)}
                />
              }
            >
              <Icon aria-hidden />
              <span>{label}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        );
      })}
    </SidebarMenu>
  );
}
