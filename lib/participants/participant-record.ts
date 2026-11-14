import type { ParticipantBasis, ParticipantStatus, ParticipantType } from "./participant-rules";

/**
 * F002 response shapes (snake_case, as in the technical spec), shared by the routes and
 * the participant screens. `effective_status` comes from the participants_effective view;
 * it is null only when no business day is open (no 未締め row, RISK-02).
 */

export type ParticipantListItem = {
  id: string;
  code: string;
  name: string;
  type: ParticipantType;
  basis: ParticipantBasis;
  basis_no: string | null;
  valid_from: string;
  valid_to: string | null;
  /** Stored status: the last explicit decision. */
  status: ParticipantStatus;
  /** BR-005 / FR-402: what every screen shows. */
  effective_status: ParticipantStatus | null;
};

export type ParticipantDetail = ParticipantListItem & {
  last_reason: string | null;
  created_at: string;
  /** FR-403: echo it back as `expected_updated_at` when editing or changing status. */
  updated_at: string;
  /** Business date D the effective status was computed for (B1). */
  reference_date: string | null;
  /** DEC-001: present only for ROLE-005 / ROLE-009; the key is absent for other roles. */
  contact?: string | null;
};

export type ExpiringItem = Omit<ParticipantListItem, "valid_from"> & {
  valid_to: string;
  /** valid_to − D: > 0 upcoming, ≤ 0 already expired (BR-006). */
  days_left: number;
};

export type ExpiringResult = {
  reference_date: string;
  days: number;
  upcoming: ExpiringItem[];
  expired: ExpiringItem[];
};

/** View the API reads (migration 0011); it has no `contact` column. */
export const PARTICIPANT_VIEW = "participants_effective";

export const LIST_COLUMNS = "id, code, name, type, basis, basis_no, valid_from, valid_to, status, effective_status";
export const DETAIL_COLUMNS = `${LIST_COLUMNS}, last_reason, created_at, updated_at, reference_date`;
export const EXPIRING_COLUMNS = "id, code, name, type, basis, basis_no, valid_to, status, effective_status, days_left";

export const PARTICIPANT_NOT_FOUND_MESSAGE = "Không tìm thấy hồ sơ";
export const STALE_MESSAGE = "Hồ sơ đã được thay đổi, hãy tải lại";
export const NO_OPEN_BUSINESS_DAY_MESSAGE = "Chưa có ngày nghiệp vụ đang mở (未締め), không xác định được ngày tham chiếu";
export const CODE_TAKEN_MESSAGE = "Mã này đã được dùng";
