import type { ErrorRef } from "@/lib/api/use-error-text";
import { issueMessage, decodeMessage } from "@/lib/i18n/zod-issue-message";
import { createLotSchema, qtyPrecisionMessage, type UnitDecimals } from "@/lib/validation/lot-schemas";

/** Raw form state of SCR-lot-intake (every input is a string), in screen order (E01-E06). */
export type LotIntakeValues = {
  wholesaler_id: string;
  shipper: string;
  item_id: string;
  package_type_id: string;
  unit: string;
  initial_qty: string;
};
export type LotIntakeField = keyof LotIntakeValues;
export type LotIntakeErrors = Partial<Record<LotIntakeField, ErrorRef>>;

export const EMPTY_INTAKE: LotIntakeValues = {
  wholesaler_id: "",
  shipper: "",
  item_id: "",
  package_type_id: "",
  unit: "",
  initial_qty: "",
};

export const INTAKE_FIELDS = Object.keys(EMPTY_INTAKE) as LotIntakeField[];

const DECIMAL_TEXT = /^-?(\d+\.?\d*|\.\d+)$/;

/** "12", "40.5", "-1" → number; "" → undefined (required); "1e3", "0x10", "1,5" → NaN (rejected). */
export function parseQty(text: string): number | undefined {
  const trimmed = text.trim();
  if (trimmed === "") return undefined;
  return DECIMAL_TEXT.test(trimmed) ? Number(trimmed) : Number.NaN;
}

/** Body of POST /api/lots (A4). */
export function toIntakePayload(values: LotIntakeValues) {
  return { ...values, initial_qty: parseQty(values.initial_qty) };
}

/**
 * Client-side run of the server's schema (same createLotSchema, same units master), so each
 * field shows its error before anything is sent. The precision rule is applied on its own as
 * well: zod skips an object refinement while another field is still invalid, and the
 * quantity error should not wait for that. Errors are refs, translated at render.
 */
export function validateLotIntake(values: LotIntakeValues, unitDecimals: UnitDecimals): LotIntakeErrors {
  const errors: LotIntakeErrors = {};
  const payload = toIntakePayload(values);
  const parsed = createLotSchema(unitDecimals).safeParse(payload);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as LotIntakeField;
      errors[field] ??= issueMessage(issue);
    }
  }

  const places = unitDecimals.get(values.unit);
  const qty = payload.initial_qty;
  if (!errors.initial_qty && places !== undefined && qty !== undefined && Number.isFinite(qty)) {
    const message = qtyPrecisionMessage(qty, places);
    if (message) errors.initial_qty = decodeMessage(message);
  }
  return errors;
}
