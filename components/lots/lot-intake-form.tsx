"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/form-field";
import { unitLabel } from "@/components/lots/lot-format";
import { LotIntakeSuccess } from "@/components/lots/lot-intake-success";
import {
  EMPTY_INTAKE,
  INTAKE_FIELDS,
  toIntakePayload,
  validateLotIntake,
  type LotIntakeErrors,
  type LotIntakeField,
} from "@/components/lots/lot-intake-values";
import { MasterSelectField } from "@/components/lots/master-select-field";
import { RadioChoiceGroup } from "@/components/lots/radio-choice-group";
import { QueryStatus } from "@/components/query-status";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { callApi } from "@/lib/api/call-api";
import { useApiQuery } from "@/lib/api/use-api-query";
import { useErrorText, type ErrorRef } from "@/lib/api/use-error-text";
import { useT } from "@/lib/i18n/i18n-provider";
import type { LotCreated, LotMasters } from "@/lib/lots/lot-record";
import { SHIPPER_MAX } from "@/lib/validation/lot-schemas";

/** SCR-lot-intake (ROLE-001): options from GET /api/lot-masters, never hard-coded (FR-001). */
export function LotIntakeForm() {
  const masters = useApiQuery<LotMasters>("/api/lot-masters");
  if (!masters.data) {
    return <QueryStatus loading={masters.loading} error={masters.error} isEmpty={false} emptyText="" onRetry={masters.reload} />;
  }
  return <IntakeForm masters={masters.data} />;
}

const fieldId = (field: LotIntakeField) => (field === "unit" ? "lot-unit-0" : `lot-${field}`);

/**
 * E01-E09 → POST /api/lots (A4). Per-field errors before sending (same schema as the server,
 * BR-001 precision from the units master); the quantity step follows the unit (case 1, kg 0.1).
 * Server answers: 422 INVALID_WHOLESALER on its field, 409 DAY_NOT_OPEN and the rest at the top
 * of the form with the input kept. Success: toast + the new lot code (E09).
 */
function IntakeForm({ masters }: { masters: LotMasters }) {
  const t = useT();
  const errorText = useErrorText();
  const unitDecimals = useMemo(() => new Map(masters.units.map((unit) => [unit.code, unit.decimal_places])), [masters.units]);
  const [values, setValues] = useState(EMPTY_INTAKE);
  const [errors, setErrors] = useState<LotIntakeErrors>({});
  const [formError, setFormError] = useState<ErrorRef | null>(null);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<LotCreated | null>(null);

  if (created) {
    return <LotIntakeSuccess lot={created} onAnother={() => { setCreated(null); setValues(EMPTY_INTAKE); }} />;
  }

  const dayOpen = masters.business_date !== null;
  const noWholesalers = masters.wholesalers.length === 0;
  const places = unitDecimals.get(values.unit);
  const qtyHint = places === undefined ? t("lots.qtyHintNoUnit") : places === 0 ? t("lots.qtyHintWhole") : t("lots.qtyHintDecimals", { places });

  function change(field: LotIntakeField, value: string) {
    const next = { ...values, [field]: value };
    setValues(next);
    setFormError(null);
    // The quantity's precision depends on the unit: re-check an entered quantity on a unit change.
    const recheckQty = field === "unit" && next.initial_qty.trim() !== "";
    setErrors((current) => ({
      ...current,
      [field]: undefined,
      ...(recheckQty ? { initial_qty: validateLotIntake(next, unitDecimals).initial_qty } : {}),
    }));
  }

  function blur(field: LotIntakeField) {
    setErrors((current) => ({ ...current, [field]: validateLotIntake(values, unitDecimals)[field] }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateLotIntake(values, unitDecimals);
    const firstInvalid = INTAKE_FIELDS.find((field) => found[field]);
    if (firstInvalid) {
      setErrors(found);
      document.getElementById(fieldId(firstInvalid))?.focus();
      return;
    }

    setSaving(true);
    const result = await callApi<LotCreated>("/api/lots", { method: "POST", body: toIntakePayload(values) });
    setSaving(false);
    if (result.ok) {
      toast.success(t("lots.created", { code: result.data.lot_code }));
      setCreated(result.data);
      return;
    }
    if (result.code === "INVALID_WHOLESALER") {
      setErrors({ wholesaler_id: result });
      document.getElementById(fieldId("wholesaler_id"))?.focus();
    } else {
      setFormError(result);
    }
  }

  // Blur-validated fields show their error in place of the hint: the form keeps (almost) its
  // height, so a Save click that blurs the field is not lost to the button moving under the pointer.
  const hintUnlessError = (field: LotIntakeField, hint: string) => (errors[field] ? undefined : hint);

  const select = (field: LotIntakeField, label: string, placeholder: string, options: LotMasters["items"]) => (
    <MasterSelectField
      id={fieldId(field)}
      label={label}
      placeholder={placeholder}
      options={options}
      value={values[field]}
      error={errorText(errors[field])}
      disabled={saving}
      onChange={(value) => change(field, value)}
    />
  );

  return (
    <form onSubmit={submit} noValidate className="flex max-w-xl flex-col gap-4">
      {dayOpen ? (
        <p className="text-sm text-muted-foreground">{t("lots.currentDay", { date: masters.business_date ?? "" })}</p>
      ) : (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {t("apiErrors.DAY_NOT_OPEN")}
        </p>
      )}
      {formError && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errorText(formError)}
        </p>
      )}

      {select("wholesaler_id", t("lots.wholesaler"), t(noWholesalers ? "lots.noWholesalers" : "lots.wholesalerPlaceholder"), masters.wholesalers)}
      <FormField id={fieldId("shipper")} label={t("lots.shipper")} required hint={hintUnlessError("shipper", t("lots.shipperHint", { max: SHIPPER_MAX }))} error={errorText(errors.shipper)}>
        {(control) => (
          <Input
            {...control}
            className="h-10"
            maxLength={SHIPPER_MAX}
            disabled={saving}
            value={values.shipper}
            onChange={(event) => change("shipper", event.target.value)}
            onBlur={() => blur("shipper")}
          />
        )}
      </FormField>
      {select("item_id", t("lots.item"), t("lots.itemPlaceholder"), masters.items)}
      {select("package_type_id", t("lots.packageType"), t("lots.packageTypePlaceholder"), masters.package_types)}
      <RadioChoiceGroup
        name="lot-unit"
        legend={t("lots.unit")}
        required
        options={masters.units.map((unit) => ({ value: unit.code, label: unitLabel(t, unit.code) }))}
        value={values.unit}
        disabled={saving}
        error={errorText(errors.unit)}
        onChange={(value) => change("unit", value)}
      />
      <FormField
        id={fieldId("initial_qty")}
        label={t("lots.initialQty")}
        required
        hint={hintUnlessError("initial_qty", qtyHint)}
        error={errorText(errors.initial_qty)}
      >
        {(control) => (
          <Input
            {...control}
            className="h-10 w-48"
            type="number"
            inputMode={places === 0 ? "numeric" : "decimal"}
            step={places === undefined ? "any" : 10 ** -places}
            min={0}
            disabled={saving}
            value={values.initial_qty}
            onChange={(event) => change("initial_qty", event.target.value)}
            onBlur={() => blur("initial_qty")}
          />
        )}
      </FormField>

      <div className="sticky bottom-0 flex gap-2 bg-background py-3">
        <Button type="submit" disabled={saving || !dayOpen || noWholesalers} aria-busy={saving}>
          {saving ? t("common.saving") : t("common.save")}
        </Button>
        <Link href="/lots" className={buttonVariants({ variant: "outline" })}>
          {t("common.cancel")}
        </Link>
      </div>
    </form>
  );
}
