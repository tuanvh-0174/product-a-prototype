import { BellIcon } from "lucide-react";
import { MockBadge } from "@/components/mock-badge";
import { formatNumber } from "@/lib/i18n/format";
import { getLocale, getT } from "@/lib/i18n/server";

/**
 * SCR-Home E03 / FR-302: fixed notification count with a Mock label (no real notifications).
 * Not interactive (there is nothing behind it), so it is not a button. The visible "Mock"
 * label hides below `sm`; the accessible text ("… (Mock)") always carries it.
 */
export async function NotificationBadgeMock({ count }: { count: number }) {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const shown = formatNumber(locale, count);
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span className="sr-only">{t("nav.notifications", { count: shown })}</span>
      <span aria-hidden="true" className="relative inline-flex size-8 items-center justify-center text-muted-foreground">
        <BellIcon className="size-[1.125rem]" />
        <span className="absolute top-0 right-0 min-w-4 rounded-full bg-destructive px-1 text-center text-[0.6875rem] leading-4 font-medium text-destructive-foreground">
          {shown}
        </span>
      </span>
      <MockBadge className="hidden sm:inline-flex" />
    </span>
  );
}
