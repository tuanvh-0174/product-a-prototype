"use client";

import { LogOutIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLogout } from "@/components/use-logout";
import type { Me } from "@/lib/auth/load-me";
import { useT } from "@/lib/i18n/i18n-provider";

/** First letter of the first and the last word ("Jane Q Doe" → "JD"); one letter for a single word. */
function initialsOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = Array.from(words[0] ?? "")[0] ?? "";
  const last = words.length > 1 ? (Array.from(words[words.length - 1])[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}

function Avatar({ name }: { name: string }) {
  return (
    <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
      {initialsOf(name)}
    </span>
  );
}

/** Avatar dropdown: who is signed in, with which roles, and sign-out. */
export function UserMenu({ displayName, roles }: { displayName: string; roles: Me["roles"] }) {
  const t = useT();
  const { pending, logout } = useLogout();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="ghost" size="icon" className="rounded-full" aria-label={`${t("shell.userMenu")} — ${displayName}`} />}
      >
        <Avatar name={displayName} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 max-w-[calc(100vw-1rem)]">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center gap-2.5 px-2 py-2 text-sm font-medium text-foreground">
            <Avatar name={displayName} />
            <span className="min-w-0 break-words">{displayName}</span>
          </DropdownMenuLabel>
          <div className="flex flex-col gap-1.5 px-2 pb-2">
            <span className="text-xs text-muted-foreground">{t("shell.roles")}</span>
            <span className="flex flex-wrap gap-1">
              {roles.map((role) => (
                <Badge key={role.code} variant="secondary" className="h-auto min-h-5 whitespace-normal py-0.5 leading-4">
                  {role.code} {role.label}
                </Badge>
              ))}
            </span>
          </div>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem closeOnClick={false} disabled={pending} aria-busy={pending} onClick={logout}>
          <LogOutIcon aria-hidden />
          {pending ? t("auth.loggingOut") : t("auth.logout")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
