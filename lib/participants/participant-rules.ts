/**
 * F002 domain rules shared by the participant screens and the /api/participants routes:
 * value sets (DISC-001..003), basis by type (BR-001), required fields by type (BR-002),
 * and the status transition table (SM-001 / DEC-002). The effective status itself is
 * never computed here: it comes from the participants_effective view (B13).
 */

export const PARTICIPANT_TYPES = ["卸売業者", "仲卸", "売買参加者", "買出人"] as const;
export type ParticipantType = (typeof PARTICIPANT_TYPES)[number];

export const PARTICIPANT_STATUSES = ["有効", "一時停止", "失効"] as const;
export type ParticipantStatus = (typeof PARTICIPANT_STATUSES)[number];

export type ParticipantBasis = "市場登録" | "許可" | "承認" | "登録";

/** BR-001: the basis follows the type; the server ignores any basis sent by a client. */
export const BASIS_BY_TYPE: Record<ParticipantType, ParticipantBasis> = {
  卸売業者: "市場登録",
  仲卸: "許可",
  売買参加者: "承認",
  買出人: "登録",
};

/** BR-002: basis_no and valid_to are required for 仲卸 / 売買参加者 (optional otherwise). */
export function requiresBasisNoAndValidTo(type: ParticipantType): boolean {
  return type === "仲卸" || type === "売買参加者";
}

export type ParticipantDateFields = {
  basis_no: string | null;
  valid_from: string;
  valid_to: string | null;
};

export type FieldIssue = { field: keyof ParticipantDateFields; message: string };

export const VALID_RANGE_MESSAGE = "Ngày hết hiệu lực phải sau ngày bắt đầu hiệu lực";

/**
 * BR-002 checks that depend on the type: required fields, and valid_to after valid_from.
 * Dates are ISO `YYYY-MM-DD` strings, so string order is date order.
 */
export function participantFieldIssues(type: ParticipantType, values: ParticipantDateFields): FieldIssue[] {
  const issues: FieldIssue[] = [];
  if (requiresBasisNoAndValidTo(type)) {
    if (!values.basis_no) issues.push({ field: "basis_no", message: "Nhập số căn cứ" });
    if (!values.valid_to) issues.push({ field: "valid_to", message: "Nhập ngày hết hiệu lực" });
  }
  if (values.valid_to && values.valid_to <= values.valid_from) {
    issues.push({ field: "valid_to", message: VALID_RANGE_MESSAGE });
  }
  return issues;
}

export const STATUS_ACTIONS = ["suspend", "resume", "expire", "reinstate"] as const;
export type StatusAction = (typeof STATUS_ACTIONS)[number];

/** Status each action leads to (SM-001). */
export const ACTION_TARGET: Record<StatusAction, ParticipantStatus> = {
  suspend: "一時停止",
  resume: "有効",
  expire: "失効",
  reinstate: "有効",
};

/** SM-001 / DEC-002: actions allowed from each effective status (and the buttons shown). */
export const ACTIONS_BY_STATUS: Record<ParticipantStatus, readonly StatusAction[]> = {
  有効: ["suspend", "expire"],
  一時停止: ["resume", "expire"],
  失効: ["reinstate"],
};

export const ACTION_LABELS: Record<StatusAction, string> = {
  suspend: "Tạm đình chỉ",
  resume: "Giải trừ",
  expire: "Chấm dứt",
  reinstate: "Cấp lại",
};

export function isParticipantStatus(value: unknown): value is ParticipantStatus {
  return typeof value === "string" && (PARTICIPANT_STATUSES as readonly string[]).includes(value);
}
