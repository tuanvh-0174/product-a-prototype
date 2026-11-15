"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { formatQtyWithUnit } from "@/components/lots/lot-format";
import { Button, buttonVariants } from "@/components/ui/button";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import type { LotCreated } from "@/lib/lots/lot-record";

type Props = { lot: LotCreated; onAnother: () => void };

/**
 * SCR-lot-intake success state (E09): the new lot code, its status and available quantity
 * (FR-213), and the three ways on: the lot detail, another intake, or the list.
 */
export function LotIntakeSuccess({ lot, onAnother }: Props) {
  const t = useT();
  const locale = useLocale();
  const headingRef = useRef<HTMLParagraphElement>(null);

  // Moves focus from the (now removed) Save button to the result, so it is announced.
  useEffect(() => headingRef.current?.focus(), []);

  const { status, available_qty: available, unit } = lot;
  const detail =
    status !== undefined && available !== undefined && unit !== undefined
      ? t("lots.createdDetail", {
          status: t(`enums.lotStatus.${status}`),
          qty: formatQtyWithUnit(t, locale, available, lot.unit_decimals ?? 0, unit),
        })
      : null;
  return (
    <div role="status" className="flex max-w-xl flex-col gap-3 rounded-xl bg-success/10 p-4 text-sm ring-1 ring-success/30">
      <p ref={headingRef} tabIndex={-1} className="text-base font-medium text-success outline-none">
        {t("lots.created", { code: lot.lot_code })}
      </p>
      {detail && <p>{detail}</p>}
      <div className="flex flex-wrap gap-2">
        <Link href={`/lots/${lot.id}`} className={buttonVariants()}>
          {t("lots.viewLot")}
        </Link>
        <Button variant="outline" onClick={onAnother}>
          {t("lots.intakeAnother")}
        </Button>
        <Link href="/lots" className={buttonVariants({ variant: "outline" })}>
          {t("lots.backToList")}
        </Link>
      </div>
    </div>
  );
}
