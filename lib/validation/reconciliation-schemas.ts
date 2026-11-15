import { z } from "zod";
import { msg } from "@/lib/i18n/zod-issue-message";

/**
 * F006 payloads, shared by the reconciliation / business-day screens and their routes. Messages are
 * catalog keys. The RPCs of migration 0017 are the authority for every business rule (day lock,
 * latest version, note required when diff_count > 0); these schemas only stop malformed input early
 * (422 VALIDATION_FAILED, technical-spec A2: a malformed date is a validation error).
 */

/** BR-004: note <= 500 characters (the RPC checks it again after trimming). */
export const RECONCILIATION_NOTE_MAX = 500;

const dateMessage = msg("reconciliation.errors.dateInvalid");

/** A1 · GET /api/reconciliations?date= (absent = current business date, B1). */
export const reconciliationQuerySchema = z.object({
  date: z.iso.date({ error: dateMessage }).optional(),
});

/** A2 · POST /api/reconciliations body. */
export const buildReconciliationSchema = z.object({
  date: z.iso.date({ error: dateMessage }),
});

/** A3 · POST /api/reconciliations/{id}/confirm body; blank = no note (the RPC trims it). */
export const confirmReconciliationSchema = z.object({
  note: z
    .string({ error: msg("validation.invalid") })
    .max(RECONCILIATION_NOTE_MAX, msg("reconciliation.errors.noteTooLong", { max: RECONCILIATION_NOTE_MAX }))
    .nullish(),
});

/** A5 · POST /api/business-days/{date}/lock: an empty JSON object, so the call needs a JSON content type. */
export const lockBusinessDaySchema = z.object({});

/** Path `{id}` of the confirm route: a malformed id can only be "not found". */
export const reconciliationIdSchema = z.uuid().transform((value) => value.toLowerCase());

/** Path `{date}` of the lock route. */
export const businessDateParamSchema = z.iso.date({ error: dateMessage });
