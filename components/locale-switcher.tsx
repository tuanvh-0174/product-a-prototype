"use client";

import { useRouter } from "next/navigation";
import { LOCALE_NAMES, LOCALES, type Locale } from "@/lib/i18n/config";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import { setLocaleCookie } from "@/lib/i18n/set-locale-cookie";
import { cn } from "@/lib/utils";

/**
 * EN / VI / 日本語 switcher (header and /login). It writes the locale cookie in the browser,
 * then refreshes so server components render again in the new language.
 */
export function LocaleSwitcher({ className }: { className?: string }) {
  const router = useRouter();
  const locale = useLocale();
  const t = useT();

  function select(next: Locale) {
    if (next === locale) return;
    setLocaleCookie(next);
    router.refresh();
  }

  return (
    <div role="group" aria-label={t("common.language")} className={cn("inline-flex gap-1 text-sm", className)}>
      {LOCALES.map((code) => (
        <button
          key={code}
          type="button"
          lang={code}
          aria-pressed={code === locale}
          onClick={() => select(code)}
          className={cn(
            "rounded-md px-2 py-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            code === locale ? "bg-secondary font-medium text-secondary-foreground" : "text-muted-foreground hover:bg-muted",
          )}
        >
          {LOCALE_NAMES[code]}
        </button>
      ))}
    </div>
  );
}
