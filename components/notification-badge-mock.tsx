import { BellIcon } from "lucide-react";
import { MockBadge } from "@/components/mock-badge";
import { getLocale, getT } from "@/lib/i18n/server";
import { formatNumber } from "@/lib/i18n/format";

/** SCR-Home E03 / FR-302: fixed notification count with a Mock label (no real notifications). */
export async function NotificationBadgeMock({ count }: { count: number }) {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const shown = formatNumber(locale, count);
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span className="sr-only">{t("nav.notifications", { count: shown })}</span>
      <span aria-hidden="true" className="inline-flex items-center gap-1">
        <BellIcon className="size-4" />
        <span className="min-w-5 rounded-full bg-primary px-1.5 text-center text-xs leading-5 text-primary-foreground">
          {shown}
        </span>
      </span>
      <MockBadge />
    </span>
  );
}
