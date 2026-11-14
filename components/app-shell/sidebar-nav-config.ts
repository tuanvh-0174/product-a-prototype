import {
  CalendarCheckIcon,
  CalendarClockIcon,
  ChartColumnIcon,
  FishIcon,
  FlaskConicalIcon,
  GavelIcon,
  HouseIcon,
  ScaleIcon,
  TruckIcon,
  UserCogIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import type { MenuHref } from "@/lib/auth/role-menu";
import type { MessageKey } from "@/lib/i18n/types";

/** Display-only grouping of the sidebar. Who sees what stays in `menuForRoles` (role-menu.ts). */
export type NavGroup = "main" | "closing" | "admin";

type NavEntry = { icon: LucideIcon; group: NavGroup };

/** Every menu href needs an icon and a group: a new href in role-menu.ts fails `tsc` until it has both. */
export const NAV_CONFIG = {
  "/participants": { icon: UsersIcon, group: "main" },
  "/participants/expiring": { icon: CalendarClockIcon, group: "main" },
  "/lots": { icon: FishIcon, group: "main" },
  "/trades": { icon: GavelIcon, group: "main" },
  "/deliveries": { icon: TruckIcon, group: "main" },
  "/reconciliation": { icon: ScaleIcon, group: "closing" },
  "/business-days": { icon: CalendarCheckIcon, group: "closing" },
  "/reports/daily": { icon: ChartColumnIcon, group: "closing" },
  "/mock": { icon: FlaskConicalIcon, group: "admin" },
  "/accounts": { icon: UserCogIcon, group: "admin" },
} as const satisfies Record<MenuHref, NavEntry>;

/** Home is not a role-menu item: every signed-in user has it. */
export const HOME_ENTRY = { href: "/", icon: HouseIcon } as const;

export const GROUP_LABEL_KEY: Record<NavGroup, MessageKey> = {
  main: "shell.groups.main",
  closing: "shell.groups.closing",
  admin: "shell.groups.admin",
};
