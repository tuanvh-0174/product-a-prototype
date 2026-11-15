import { z } from "zod";
import { msg } from "@/lib/i18n/zod-issue-message";
import { LOT_STATUSES } from "@/lib/lots/lot-record";

/**
 * F003 payloads, shared by the lot screens and the /api/lots* routes. Messages are catalog keys.
 * Unit precision (BR-001) is data-driven: callers pass the decimal_places of each unit, read
 * from the units master (A1 on the client, the units table on the server). create_lot checks
 * it once more against the same table, and the lots CHECK constraints are the last layer.
 */

export const SHIPPER_MAX = 100;
/** §4.6 NOTE_MAX_LENGTH (BR-006). */
export const NOTE_MAX = 500;
/** lots.initial_qty is numeric(12,1): at most 11 integer digits. */
const QTY_MAX = 99_999_999_999;
const CODE_MAX = 20;

/** Digits after the decimal point of a JS number (exact: String() is the shortest round-trip form). */
export function countDecimals(value: number): number {
  const text = String(value);
  if (/e/i.test(text)) return Number.POSITIVE_INFINITY; // 1e-7 and friends: never a valid quantity
  const dot = text.indexOf(".");
  return dot === -1 ? 0 : text.length - dot - 1;
}

/** BR-001: message key when `value` has more decimals than the unit allows, else null. */
export function qtyPrecisionMessage(value: number, decimalPlaces: number): string | null {
  if (countDecimals(value) <= decimalPlaces) return null;
  return decimalPlaces === 0 ? msg("lots.errors.qtyWhole") : msg("lots.errors.qtyDecimals", { places: decimalPlaces });
}

/** Unit code → decimal_places (units master). */
export type UnitDecimals = ReadonlyMap<string, number>;

const shipperMessage = msg("lots.errors.shipperRequired", { max: SHIPPER_MAX });
const unitMessage = msg("lots.errors.unitRequired");

/**
 * A4 · POST /api/lots body (FR-211, BR-001). `unit` must be a code of `unitDecimals`, and
 * `initial_qty` > 0 with at most that unit's decimal places. status, available_qty, lot_code,
 * business_date and created_by are not accepted: create_lot sets them (unknown keys dropped).
 */
export function createLotSchema(unitDecimals: UnitDecimals) {
  return z
    .object({
      wholesaler_id: z.uuid({ error: msg("lots.errors.wholesalerRequired") }),
      shipper: z.string({ error: shipperMessage }).trim().min(1, shipperMessage).max(SHIPPER_MAX, shipperMessage),
      item_id: z.uuid({ error: msg("lots.errors.itemRequired") }),
      package_type_id: z.uuid({ error: msg("lots.errors.packageTypeRequired") }),
      unit: z.string({ error: unitMessage }).refine((code) => unitDecimals.has(code), unitMessage),
      initial_qty: z
        .number({ error: msg("lots.errors.qtyRequired") })
        .positive(msg("lots.errors.qtyPositive"))
        .max(QTY_MAX, msg("lots.errors.qtyTooLarge")),
    })
    .superRefine((value, ctx) => {
      const places = unitDecimals.get(value.unit);
      const message = places === undefined ? null : qtyPrecisionMessage(value.initial_qty, places);
      if (message) ctx.addIssue({ code: "custom", path: ["initial_qty"], message });
    });
}

export type CreateLotInput = z.infer<ReturnType<typeof createLotSchema>>;

const resultMessage = msg("lots.errors.resultRequired");
const noteMessage = msg("lots.errors.noteTooLong", { max: NOTE_MAX });

/**
 * A5 · POST /api/lots/{id}/appraisals body (BR-006, BR-008). `result_code` has no default;
 * `based_on_appraisal_id` is required and may be null (no appraisal yet when the screen
 * opened). appraised_by is never accepted (BR-007: the session user).
 */
export const appraisalSchema = z.object({
  result_code: z.string({ error: resultMessage }).trim().min(1, resultMessage).max(CODE_MAX, resultMessage),
  note: z
    .string({ error: noteMessage })
    .trim()
    .max(NOTE_MAX, noteMessage)
    .nullish()
    .transform((value) => value || null),
  based_on_appraisal_id: z.uuid({ error: msg("apiErrors.STALE_LOT") }).nullable(),
});

const filterMessage = msg("lots.errors.filterInvalid");

/** A2 · GET /api/lots?business_date=&status=&wholesaler_id=&item_id= (FR-201, AND-combined). */
export const lotListQuerySchema = z.object({
  business_date: z.iso.date({ error: filterMessage }).optional(),
  status: z.enum(LOT_STATUSES, { error: filterMessage }).optional(),
  wholesaler_id: z.uuid({ error: filterMessage }).optional(),
  item_id: z.uuid({ error: filterMessage }).optional(),
});

/** Path `{id}` of the lot routes: a malformed id can only be "not found". */
export const lotIdSchema = z.uuid().transform((value) => value.toLowerCase());
