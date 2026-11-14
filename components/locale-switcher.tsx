"use client";

import { GlobeIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { isLocale, LOCALES } from "@/lib/i18n/config";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import { LOCALE_NAMES } from "@/lib/i18n/messages/locale-names";
import { setLocaleCookie } from "@/lib/i18n/set-locale-cookie";
import { cn } from "@/lib/utils";

const LOCALE_ITEMS = LOCALES.map((code) => ({ value: code, label: LOCALE_NAMES[code] }));

/**
 * Language dropdown (header and /login). It writes the locale cookie in the browser,
 * then refreshes so server components render again in the new language.
 */
export function LocaleSwitcher({ className }: { className?: string }) {
  const router = useRouter();
  const locale = useLocale();
  const t = useT();

  function select(next: unknown) {
    if (!isLocale(next) || next === locale) return;
    setLocaleCookie(next);
    router.refresh();
  }

  return (
    <Select value={locale} onValueChange={select} items={LOCALE_ITEMS}>
      <SelectTrigger size="sm" aria-label={t("common.language")} className={cn("gap-1.5", className)}>
        <GlobeIcon className="text-muted-foreground" aria-hidden />
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end" alignItemWithTrigger={false}>
        {LOCALE_ITEMS.map((item) => (
          <SelectItem key={item.value} value={item.value} lang={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
