"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { formatQtyWithUnit } from "@/components/lots/lot-format";
import { formatYen } from "@/components/trades/trade-format";
import { buttonVariants } from "@/components/ui/button";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import type { TradeCreated } from "@/lib/trades/trade-record";

/** The closed trade plus what the screen knew about its lot (for the unit of the remaining quantity). */
export type ClosedTrade = TradeCreated & { lot_unit: string; lot_unit_decimals: number };

/**
 * R4 success block (FR-205): trade code, kind, amount and the lot's remaining available quantity
 * ("sold out" at 0, DEC-003), with the way to the trade list. Focus moves here so it is announced.
 */
export function TradeClosedResult({ closed }: { closed: ClosedTrade }) {
  const t = useT();
  const locale = useLocale();
  const headingRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => headingRef.current?.focus(), [closed.trade.id]);

  const remaining =
    closed.available_qty === 0
      ? t("trades.soldOut")
      : formatQtyWithUnit(t, locale, closed.available_qty, closed.lot_unit_decimals, closed.lot_unit);
  return (
    <div role="status" className="flex flex-col gap-2 rounded-xl bg-success/10 p-4 text-sm ring-1 ring-success/30">
      <p ref={headingRef} tabIndex={-1} className="text-base font-medium text-success outline-none">
        {t("trades.closed", { code: closed.trade.trade_code })}
      </p>
      <p>
        {t("trades.closedDetail", {
          kind: t(`enums.tradeKind.${closed.trade.kind}`),
          amount: formatYen(locale, closed.trade.amount),
          qty: remaining,
        })}
      </p>
      <Link href="/trades" className={buttonVariants({ variant: "outline", size: "sm", className: "w-fit" })}>
        {t("trades.viewList")}
      </Link>
    </div>
  );
}
