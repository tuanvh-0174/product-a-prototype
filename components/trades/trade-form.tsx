"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/form-field";
import { formatQtyWithUnit } from "@/components/lots/lot-format";
import { QueryStatus } from "@/components/query-status";
import { TradeClosedResult, type ClosedTrade } from "@/components/trades/trade-closed-result";
import { TradeFormFields, tradeFieldId } from "@/components/trades/trade-form-fields";
import {
  emptyTradeValues,
  toTradePayload,
  TRADE_FIELDS,
  validateTrade,
  type TradeFormErrors,
  type TradeFormField,
  type TradeFormValues,
} from "@/components/trades/trade-form-values";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { callApi } from "@/lib/api/call-api";
import { useApiQuery, type ApiQuery } from "@/lib/api/use-api-query";
import { useErrorText, type ErrorRef } from "@/lib/api/use-error-text";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import type { TradeCreated, TradeKind, TradeOptions } from "@/lib/trades/trade-record";

/** Server refusals that belong to one field (shown under it, focus moves there). */
const FIELD_FOR_CODE: Partial<Record<string, TradeFormField>> = {
  LOT_NOT_TRADABLE: "lot_id",
  BUYER_NOT_ELIGIBLE: "buyer_id",
  QTY_EXCEEDS_AVAILABLE: "qty",
};
/** Refusals after which the options are stale (stock, eligibility or the day changed meanwhile). */
const RELOAD_CODES = new Set(["LOT_NOT_TRADABLE", "BUYER_NOT_ELIGIBLE", "QTY_EXCEEDS_AVAILABLE", "DAY_LOCKED", "NO_BUSINESS_DAY"]);

/**
 * SCR-aitai-trade-entry and SCR-seri-result-entry: one form, `kind` adds the result time (E08)
 * and names the buyer "winning bidder" (DRY: both screens, one component, one RPC). The business
 * date (E01) defaults to the current one; changing it reloads the lot and buyer choices.
 */
export function TradeForm({ kind }: { kind: TradeKind }) {
  const [date, setDate] = useState("");
  const options = useApiQuery<TradeOptions>(`/api/trades/options${date ? `?business_date=${date}` : ""}`);
  if (!options.data) {
    return <QueryStatus loading={options.loading} error={options.error} isEmpty={false} emptyText="" onRetry={options.reload} />;
  }
  return <TradeFormBody kind={kind} options={options} data={options.data} date={date || (options.data.business_date ?? "")} onDateChange={setDate} />;
}

type BodyProps = {
  kind: TradeKind;
  options: ApiQuery<TradeOptions>;
  data: TradeOptions;
  date: string;
  onDateChange: (value: string) => void;
};

/**
 * Per-field checks on blur and before sending (same zod schema as the server, plus the selected
 * lot's precision and stock); close_trade decides again. Lot / buyer / quantity refusals land on
 * their field, everything else (day locked, ...) at the top, with the input kept (DEC-002).
 * Success: toast + R4 result, the form is cleared and the choices reload (DEC-003).
 */
function TradeFormBody({ kind, options, data, date, onDateChange }: BodyProps) {
  const t = useT();
  const locale = useLocale();
  const errorText = useErrorText();
  const [values, setValues] = useState<TradeFormValues>(emptyTradeValues);
  const [errors, setErrors] = useState<TradeFormErrors>({});
  const [formError, setFormError] = useState<ErrorRef | null>(null);
  const [saving, setSaving] = useState(false);
  const [closed, setClosed] = useState<ClosedTrade | null>(null);

  const lot = data.lots.find((row) => row.id === values.lot_id);
  const ready = !options.loading && !options.error;
  const notice = !ready
    ? null
    : data.business_date === null
      ? t("apiErrors.NO_OPEN_BUSINESS_DAY")
      : data.day_status === null
        ? t("apiErrors.NO_BUSINESS_DAY")
        : data.day_status === "締め済み"
          ? t("trades.dayLocked")
          : null;
  const canSubmit = ready && !saving && data.day_status === "未締め" && data.lots.length > 0 && data.buyers.length > 0;

  /** A lot or buyer that left the choices (sold out, no longer eligible) counts as not selected. */
  function check(next: TradeFormValues): TradeFormErrors {
    const nextLot = data.lots.find((row) => row.id === next.lot_id);
    const buyerKnown = data.buyers.some((row) => row.id === next.buyer_id);
    const available = nextLot ? formatQtyWithUnit(t, locale, nextLot.available_qty, nextLot.unit_decimals, nextLot.unit) : "";
    const known = { ...next, lot_id: nextLot ? next.lot_id : "", buyer_id: buyerKnown ? next.buyer_id : "" };
    return validateTrade(kind, date, known, nextLot, available);
  }

  function change(field: TradeFormField, value: string) {
    const next = { ...values, [field]: value };
    setValues(next);
    setFormError(null);
    const recheckQty = field === "lot_id" && next.qty.trim() !== "";
    setErrors((current) => ({ ...current, [field]: undefined, ...(recheckQty ? { qty: check(next).qty } : {}) }));
  }

  function changeDate(value: string) {
    onDateChange(value);
    setValues((current) => ({ ...current, lot_id: "", buyer_id: "" }));
    setErrors((current) => ({ ...current, business_date: undefined, lot_id: undefined, buyer_id: undefined }));
    setFormError(null);
    setClosed(null);
  }

  function clear() {
    setValues(emptyTradeValues());
    setErrors({});
    setFormError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;
    const found = check(values);
    const firstInvalid = (["business_date", ...TRADE_FIELDS] as const).find((field) => found[field]);
    if (firstInvalid) {
      setErrors(found);
      document.getElementById(tradeFieldId(firstInvalid))?.focus();
      return;
    }

    setSaving(true);
    setFormError(null);
    const path = kind === "せり" ? "/api/trades/seri" : "/api/trades/aitai";
    const result = await callApi<TradeCreated>(path, { method: "POST", body: toTradePayload(kind, date, values) });
    setSaving(false);
    if (result.ok) {
      toast.success(t("trades.closed", { code: result.data.trade.trade_code }));
      setClosed({ ...result.data, lot_unit: lot?.unit ?? "", lot_unit_decimals: lot?.unit_decimals ?? 0 });
      setValues(emptyTradeValues());
      setErrors({});
      options.reload();
      return;
    }
    const field = FIELD_FOR_CODE[result.code];
    if (field) {
      setErrors({ [field]: result });
      document.getElementById(tradeFieldId(field))?.focus();
    } else {
      setFormError(result);
    }
    if (RELOAD_CODES.has(result.code)) options.reload();
  }

  return (
    <form onSubmit={submit} noValidate className="flex max-w-xl flex-col gap-4">
      <FormField id={tradeFieldId("business_date")} label={t("trades.businessDate")} required error={errorText(errors.business_date)}>
        {(control) => (
          <Input {...control} className="h-10 w-48" type="date" value={date} disabled={saving} onChange={(event) => changeDate(event.target.value)} />
        )}
      </FormField>
      {notice && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {notice}
        </p>
      )}
      {options.error && <QueryStatus loading={false} error={options.error} isEmpty={false} emptyText="" onRetry={options.reload} />}
      {formError && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errorText(formError)}
        </p>
      )}

      <TradeFormFields
        kind={kind}
        options={data}
        lot={lot}
        values={values}
        errors={errors}
        disabled={saving || !ready}
        onChange={change}
        onBlur={(field) => setErrors((current) => ({ ...current, [field]: check(values)[field] }))}
      />

      <div className="sticky bottom-0 flex flex-wrap gap-2 bg-background py-3">
        <Button type="submit" disabled={!canSubmit} aria-busy={saving}>
          {saving ? t("trades.submitting") : t("trades.submit")}
        </Button>
        <Button type="button" variant="outline" disabled={saving} onClick={clear}>
          {t("trades.clear")}
        </Button>
      </div>
      {closed && <TradeClosedResult closed={closed} />}
    </form>
  );
}
