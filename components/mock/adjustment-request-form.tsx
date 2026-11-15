"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FilterSelect } from "@/components/filter-select";
import { FormField } from "@/components/form-field";
import { formatQtyWithUnit } from "@/components/lots/lot-format";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import type { MessageKey } from "@/lib/i18n/types";
import { MOCK_TRADES } from "@/lib/mock/sample-mock-screen-data";

const TEXTAREA_CLASS =
  "min-h-20 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30";

/**
 * SCR-mock-screens P1 (E10-E13): the adjustment request form over sample trades. Checks are UI only
 * (qty > 0, reason not blank); Send never calls an API and only shows "Mock — nothing is saved".
 */
export function AdjustmentRequestForm() {
  const t = useT();
  const locale = useLocale();
  const [tradeCode, setTradeCode] = useState<string>(MOCK_TRADES[0].code);
  const [qty, setQty] = useState(String(MOCK_TRADES[0].qty));
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState<{ qty?: MessageKey; reason?: MessageKey }>({});

  function qtyError(value: string): MessageKey | undefined {
    const number = Number(value);
    return value.trim() === "" || !Number.isFinite(number) || number <= 0 ? "mock.adjustment.qtyInvalid" : undefined;
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = { qty: qtyError(qty), reason: reason.trim() === "" ? ("mock.adjustment.reasonRequired" as const) : undefined };
    setErrors(next);
    if (next.qty || next.reason) return;
    toast.info(t("mock.noWrite"));
  }

  return (
    <Card>
      <CardContent>
        <form onSubmit={submit} noValidate className="flex max-w-xl flex-col gap-2">
          <FormField id="mock-trade" label={t("mock.adjustment.trade")}>
            {(control) => (
              <FilterSelect
                {...control}
                className="h-10"
                value={tradeCode}
                onChange={(event) => setTradeCode(event.target.value)}
                options={MOCK_TRADES.map((trade) => ({
                  value: trade.code,
                  label: t("mock.adjustment.tradeOption", {
                    code: trade.code,
                    item: trade.item,
                    qty: formatQtyWithUnit(t, locale, trade.qty, trade.unitDecimals, trade.unit),
                  }),
                }))}
              />
            )}
          </FormField>
          <FormField id="mock-qty" label={t("mock.adjustment.proposedQty")} error={errors.qty && t(errors.qty)}>
            {(control) => (
              <Input {...control} type="number" inputMode="decimal" min={0} className="h-10 w-40" value={qty} onChange={(event) => setQty(event.target.value)} onBlur={() => setErrors((e) => ({ ...e, qty: qtyError(qty) }))} />
            )}
          </FormField>
          <FormField id="mock-reason" label={t("mock.adjustment.reason")} required error={errors.reason && t(errors.reason)}>
            {(control) => <textarea {...control} className={TEXTAREA_CLASS} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} />}
          </FormField>
          <Button type="submit" className="h-10 w-fit">
            {t("mock.adjustment.submit")}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
