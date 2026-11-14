import { z } from "zod";
import {
  participantFieldIssues,
  PARTICIPANT_STATUSES,
  PARTICIPANT_TYPES,
  STATUS_ACTIONS,
  VALID_RANGE_MESSAGE,
} from "@/lib/participants/participant-rules";

/** F002 payloads, shared by the participant screens and the /api/participants routes. */

const CODE_MAX = 20;
const NAME_MAX = 100;
const BASIS_NO_MAX = 50;
const CONTACT_MAX = 200;
const REASON_MAX = 500;
const SEARCH_MAX = 100;
export const EXPIRY_DAYS_DEFAULT = 30;
export const EXPIRY_DAYS_MIN = 1;
export const EXPIRY_DAYS_MAX = 180;
export const EXPIRY_DAYS_MESSAGE = `Nhập số ngày nguyên từ ${EXPIRY_DAYS_MIN} đến ${EXPIRY_DAYS_MAX}`;

const emptyToNull = (value: unknown) => (value === "" ? null : value);

/** Optional free text: trimmed, "" / missing → null. */
const optionalText = (max: number, message: string) =>
  z
    .string({ error: message })
    .trim()
    .max(max, message)
    .nullish()
    .transform((value) => value || null);

/** Optional ISO date (YYYY-MM-DD, calendar-checked by zod): "" / missing → null. */
const optionalDate = (message: string) =>
  z.preprocess(emptyToNull, z.iso.date({ error: message }).nullish()).transform((value) => value ?? null);

const name = z
  .string({ error: "Nhập tên" })
  .trim()
  .min(1, "Nhập tên")
  .max(NAME_MAX, `Tên tối đa ${NAME_MAX} ký tự`);
const basisNo = optionalText(BASIS_NO_MAX, `Số căn cứ tối đa ${BASIS_NO_MAX} ký tự`);
const validFrom = z.iso.date({ error: "Nhập ngày bắt đầu hiệu lực" });
const validTo = optionalDate("Ngày hết hiệu lực không hợp lệ");
const contactMessage = `Liên hệ tối đa ${CONTACT_MAX} ký tự`;
const contact = optionalText(CONTACT_MAX, contactMessage);
/** PATCH: key omitted → undefined (stored value kept); "" / null → null (cleared). */
const contactPatch = z
  .string({ error: contactMessage })
  .trim()
  .max(CONTACT_MAX, contactMessage)
  .nullish()
  .transform((value) => (value === undefined ? undefined : value || null));
const reason = z
  .string({ error: "Nhập lý do" })
  .trim()
  .min(1, "Nhập lý do")
  .max(REASON_MAX, `Lý do tối đa ${REASON_MAX} ký tự`);
/** FR-403: the updated_at the client loaded, echoed back verbatim for the optimistic lock. */
const expectedUpdatedAt = z.iso.datetime({ offset: true, error: "Hồ sơ đã được thay đổi, hãy tải lại" });

/**
 * A3 · POST /api/participants. `basis` and `status` are not accepted (set by the server,
 * BR-001); unknown keys are dropped. BR-003: code is letters and digits only, fixed later.
 */
export const createParticipantSchema = z
  .object({
    type: z.enum(PARTICIPANT_TYPES, { error: "Chọn loại người tham gia" }),
    code: z
      .string({ error: "Nhập mã gồm chữ và số" })
      .trim()
      .regex(/^[A-Za-z0-9]+$/, "Nhập mã gồm chữ và số")
      .max(CODE_MAX, `Mã tối đa ${CODE_MAX} ký tự`),
    name,
    basis_no: basisNo,
    valid_from: validFrom,
    valid_to: validTo,
    contact,
  })
  .superRefine((value, ctx) => {
    for (const issue of participantFieldIssues(value.type, value)) {
      ctx.addIssue({ code: "custom", path: [issue.field], message: issue.message });
    }
  });

/**
 * A4 · PATCH /api/participants/{id}: the full set of editable fields (code and type are
 * fixed, FR-001); `contact` may be left out to keep the stored value. Type-dependent checks (BR-002) need the stored type, so the route runs
 * participantFieldIssues after loading the row; only the date order is checked here.
 */
export const updateParticipantSchema = z
  .object({
    name,
    basis_no: basisNo,
    valid_from: validFrom,
    valid_to: validTo,
    contact: contactPatch,
    reason,
    expected_updated_at: expectedUpdatedAt,
  })
  .refine((value) => !value.valid_to || value.valid_to > value.valid_from, {
    path: ["valid_to"],
    message: VALID_RANGE_MESSAGE,
  });

/** A5 · POST /api/participants/{id}/status. `valid_to` is used (and required) only by reinstate. */
export const participantStatusSchema = z.object({
  action: z.enum(STATUS_ACTIONS, { error: "Thao tác không hợp lệ" }),
  reason,
  valid_to: validTo,
  expected_updated_at: expectedUpdatedAt,
});

/** A1 · GET /api/participants?type=&status=&q= (status filters the effective status). */
export const participantListQuerySchema = z.object({
  type: z.enum(PARTICIPANT_TYPES, { error: "Loại người tham gia không hợp lệ" }).optional(),
  status: z.enum(PARTICIPANT_STATUSES, { error: "Trạng thái không hợp lệ" }).optional(),
  q: z.string().trim().max(SEARCH_MAX, "Từ khoá tìm kiếm quá dài").optional(),
});

/** A6 · GET /api/participants/expiring?days=&includeExpired= (BR-006, FR-352). */
export const expiringQuerySchema = z.object({
  days: z.coerce
    .number({ error: EXPIRY_DAYS_MESSAGE })
    .int(EXPIRY_DAYS_MESSAGE)
    .min(EXPIRY_DAYS_MIN, EXPIRY_DAYS_MESSAGE)
    .max(EXPIRY_DAYS_MAX, EXPIRY_DAYS_MESSAGE)
    .default(EXPIRY_DAYS_DEFAULT),
  includeExpired: z
    .enum(["true", "false"], { error: "includeExpired phải là true hoặc false" })
    .default("false")
    .transform((value) => value === "true"),
});

/** Path `{id}` of the participant routes: a malformed id can only be "not found". Lower-cased for stable lookups. */
export const participantIdSchema = z.uuid().transform((value) => value.toLowerCase());
