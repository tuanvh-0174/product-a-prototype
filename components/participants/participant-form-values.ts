import type { ErrorRef } from "@/lib/api/use-error-text";
import { issueMessage } from "@/lib/i18n/zod-issue-message";
import type { ParticipantDetail } from "@/lib/participants/participant-record";
import { participantFieldIssues, PARTICIPANT_TYPES, type ParticipantType } from "@/lib/participants/participant-rules";
import { createParticipantSchema, updateParticipantSchema } from "@/lib/validation/participant-schemas";

/** Raw form state of SCR-participant-detail (every input is a string). */
export type ParticipantFormValues = {
  type: string;
  code: string;
  name: string;
  basis_no: string;
  valid_from: string;
  valid_to: string;
  contact: string;
  reason: string;
};
export type ParticipantFormField = keyof ParticipantFormValues;
export type ParticipantFormErrors = Partial<Record<ParticipantFormField, ErrorRef>>;

export function initialFormValues(participant?: ParticipantDetail): ParticipantFormValues {
  return {
    type: participant?.type ?? "",
    code: participant?.code ?? "",
    name: participant?.name ?? "",
    basis_no: participant?.basis_no ?? "",
    valid_from: participant?.valid_from ?? "",
    valid_to: participant?.valid_to ?? "",
    contact: participant?.contact ?? "",
    reason: "",
  };
}

export function isParticipantType(value: string): value is ParticipantType {
  return (PARTICIPANT_TYPES as readonly string[]).includes(value);
}

/**
 * Client-side copy of the server checks (same zod schemas + BR-002 rules), so errors show
 * next to each field before anything is sent (FR-303). The server re-validates everything.
 * Create: the type comes from the form; edit: the stored type of `participant`.
 * Errors are message refs, translated when rendered (so they follow the language switch).
 */
export function validateParticipantForm(
  values: ParticipantFormValues,
  participant: ParticipantDetail | undefined,
): ParticipantFormErrors {
  const errors: ParticipantFormErrors = {};
  const parsed = participant
    ? updateParticipantSchema.safeParse({ ...values, expected_updated_at: participant.updated_at })
    : createParticipantSchema.safeParse(values);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as ParticipantFormField;
      errors[field] ??= issueMessage(issue);
    }
  }

  const type = participant?.type ?? values.type;
  if (isParticipantType(type) && values.valid_from) {
    const dates = { basis_no: values.basis_no.trim() || null, valid_from: values.valid_from, valid_to: values.valid_to || null };
    for (const issue of participantFieldIssues(type, dates)) errors[issue.field] ??= issueMessage(issue);
  }
  return errors;
}
