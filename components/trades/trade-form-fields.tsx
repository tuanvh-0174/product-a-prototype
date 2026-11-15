"use client";

import { FilterSelect } from "@/components/filter-select";
import { FormField } from "@/components/form-field";
import { formatQtyWithUnit, unitLabel } from "@/components/lots/lot-format";
import { parseQty } from "@/components/lots/lot-intake-values";
import { formatYen, participantTypeLabel } from "@/components/trades/trade-format";
import type { TradeFormErrors, TradeFormField, TradeFormValues } from "@/components/trades/trade-form-values";
import { Input } from "@/components/ui/input";
import { useErrorText } from "@/lib/api/use-error-text";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import { tradeAmount, type TradeKind, type TradeLotOption, type TradeOptions } from "@/lib/trades/trade-record";

export const tradeFieldId = (field: TradeFormField | "business_date") => `trade-${field}`;

type Props = {
  kind: TradeKind;
  options: TradeOptions;
  lot: TradeLotOption | undefined;
  values: TradeFormValues;
  errors: TradeFormErrors;
  disabled: boolean;
  onChange: (field: TradeFormField, value: string) => void;
  onBlur: (field: TradeFormField) => void;
};

/**
 * R2 + R3 of both trade screens: lot (E02) with its unit / available (E03 / E04), buyer or
 * winning bidder (E05), quantity (E06), unit price (E07), せり result time (E08), then amount and
 * available-after (E08 / E09 of 相対). Options come from GET /api/trades/options, never hard-coded.
 * Blur-validated fields show their error in place of the hint (fixed message row, FormField).
 */
export function TradeFormFields({ kind, options, lot, values, errors, disabled, onChange, onBlur }: Props) {
  const t = useT();
  const locale = useLocale();
  const errorText = useErrorText();
  const seri = kind === "せり";
  const qty = parseQty(values.qty);
  const price = parseQty(values.unit_price);
  const qtyValid = qty !== undefined && Number.isFinite(qty) && qty > 0;
  const fmt = (value: number) => (lot ? formatQtyWithUnit(t, locale, value, lot.unit_decimals, lot.unit) : "—");
  const hint = (field: TradeFormField, text: string) => (errors[field] ? undefined : text);
  const qtyHint = !lot ? t("trades.qtyHintNoLot") : lot.unit_decimals === 0 ? t("trades.qtyHintWhole") : t("trades.qtyHintDecimals", { places: lot.unit_decimals });

  const lotOptions = options.lots.map((row) => ({
    value: row.id,
    label: `${row.lot_code} · ${row.item_name ?? "—"} · ${row.package_type_name ?? "—"}`,
  }));
  const buyerOptions = options.buyers.map((row) => ({
    value: row.id,
    label: `${row.code} · ${row.name} · ${participantTypeLabel(t, row.type)}`,
  }));
  const noBuyers = seri ? t("trades.noWinners") : t("trades.noBuyers");

  return (
    <>
      <FormField id={tradeFieldId("lot_id")} label={t("trades.lot")} required error={errorText(errors.lot_id)}>
        {(control) => (
          <FilterSelect
            {...control}
            className="h-10"
            value={values.lot_id}
            placeholder={lotOptions.length === 0 ? t("trades.noLots") : t("trades.lotPlaceholder")}
            options={lotOptions}
            disabled={disabled || lotOptions.length === 0}
            onChange={(event) => onChange("lot_id", event.target.value)}
          />
        )}
      </FormField>
      {lot && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-muted-foreground">{t("trades.unit")}</dt>
          <dd>{unitLabel(t, lot.unit)}</dd>
          <dt className="text-muted-foreground">{t("trades.available")}</dt>
          <dd className="font-semibold tabular-nums">{fmt(lot.available_qty)}</dd>
        </dl>
      )}

      <FormField id={tradeFieldId("buyer_id")} label={seri ? t("trades.winner") : t("trades.buyer")} required error={errorText(errors.buyer_id)}>
        {(control) => (
          <FilterSelect
            {...control}
            className="h-10"
            value={values.buyer_id}
            placeholder={buyerOptions.length === 0 ? noBuyers : seri ? t("trades.winnerPlaceholder") : t("trades.buyerPlaceholder")}
            options={buyerOptions}
            disabled={disabled || buyerOptions.length === 0}
            onChange={(event) => onChange("buyer_id", event.target.value)}
          />
        )}
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id={tradeFieldId("qty")} label={t("trades.qty")} required hint={hint("qty", qtyHint)} error={errorText(errors.qty)}>
          {(control) => (
            <Input
              {...control}
              className="h-10"
              type="number"
              inputMode={lot?.unit_decimals === 0 ? "numeric" : "decimal"}
              step={lot ? 10 ** -lot.unit_decimals : "any"}
              min={0}
              disabled={disabled}
              value={values.qty}
              onChange={(event) => onChange("qty", event.target.value)}
              onBlur={() => onBlur("qty")}
            />
          )}
        </FormField>
        <FormField id={tradeFieldId("unit_price")} label={t("trades.unitPrice")} required hint={hint("unit_price", t("trades.unitPriceHint"))} error={errorText(errors.unit_price)}>
          {(control) => (
            <Input
              {...control}
              className="h-10"
              type="number"
              inputMode="numeric"
              step={1}
              min={1}
              disabled={disabled}
              value={values.unit_price}
              onChange={(event) => onChange("unit_price", event.target.value)}
              onBlur={() => onBlur("unit_price")}
            />
          )}
        </FormField>
      </div>

      {seri && (
        <FormField id={tradeFieldId("result_time")} label={t("trades.resultTime")} required hint={hint("result_time", t("trades.resultTimeHint"))} error={errorText(errors.result_time)}>
          {(control) => (
            <Input
              {...control}
              className="h-10 w-40"
              type="time"
              disabled={disabled}
              value={values.result_time}
              onChange={(event) => onChange("result_time", event.target.value)}
              onBlur={() => onBlur("result_time")}
            />
          )}
        </FormField>
      )}

      <dl aria-live="polite" className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-lg bg-muted/50 px-3 py-2 text-sm">
        <dt className="text-muted-foreground">{t("trades.amount")}</dt>
        <dd className="font-semibold tabular-nums">
          {qtyValid && price !== undefined && Number.isInteger(price) && price > 0 ? formatYen(locale, tradeAmount(qty, price)) : "—"}
        </dd>
        <dt className="text-muted-foreground">{t("trades.remainingAfter")}</dt>
        <dd className="tabular-nums">{lot && qtyValid ? fmt(Math.max(0, Math.round((lot.available_qty - qty) * 10) / 10)) : "—"}</dd>
      </dl>
    </>
  );
}
