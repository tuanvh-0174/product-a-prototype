import { BellIcon } from "lucide-react";
import { MockBadge } from "@/components/mock-badge";

/** SCR-Home E03 / FR-302: fixed notification count with a Mock label (no real notifications). */
export function NotificationBadgeMock({ count }: { count: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm">
      <span className="sr-only">{count} thông báo (Mock)</span>
      <span aria-hidden="true" className="inline-flex items-center gap-1">
        <BellIcon className="size-4" />
        <span className="min-w-5 rounded-full bg-primary px-1.5 text-center text-xs leading-5 text-primary-foreground">
          {count}
        </span>
      </span>
      <MockBadge />
    </span>
  );
}
