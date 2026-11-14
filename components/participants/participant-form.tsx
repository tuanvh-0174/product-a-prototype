"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FilterSelect } from "@/components/filter-select";
import { FormField } from "@/components/form-field";
import {
  initialFormValues,
  isParticipantType,
  validateParticipantForm,
  type ParticipantFormErrors,
  type ParticipantFormField,
} from "@/components/participants/participant-form-values";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { callApi } from "@/lib/api/call-api";
import type { ParticipantDetail } from "@/lib/participants/participant-record";
import { BASIS_BY_TYPE, PARTICIPANT_TYPES, requiresBasisNoAndValidTo } from "@/lib/participants/participant-rules";

const TYPE_OPTIONS = PARTICIPANT_TYPES.map((type) => ({ value: type, label: type }));
const TEXTAREA_CLASS =
  "min-h-20 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive dark:bg-input/30";

type Props =
  | { mode: "create" }
  | { mode: "edit"; participant: ParticipantDetail; onSaved: () => void; onCancel: () => void };

/**
 * SCR-participant-detail form (ROLE-005 only). Create → POST /api/participants (A3), then the
 * new profile's page. Edit → PATCH /api/participants/{id} (A4) with the loaded updated_at
 * (FR-403); code and type stay locked (FR-001); reason is required (BR-007); an expired
 * profile cannot change its end date (BR-009). Basis follows the type, never chosen (FR-302).
 */
export function ParticipantForm(props: Props) {
  const router = useRouter();
  const participant = props.mode === "edit" ? props.participant : undefined;
  const [values, setValues] = useState(() => initialFormValues(participant));
  const [errors, setErrors] = useState<ParticipantFormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const type = participant?.type ?? (isParticipantType(values.type) ? values.type : null);
  const licensed = type !== null && requiresBasisNoAndValidTo(type);
  const validToLocked = participant?.effective_status === "失効";

  function change(field: ParticipantFormField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
  }

  function blur(field: ParticipantFormField) {
    setErrors((current) => ({ ...current, [field]: validateParticipantForm(values, participant)[field] }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateParticipantForm(values, participant);
    if (Object.values(found).some(Boolean)) {
      setErrors(found);
      return;
    }

    setSaving(true);
    const { reason, type: formType, code, ...editable } = values;
    const result = participant
      ? await callApi<ParticipantDetail>(`/api/participants/${participant.id}`, {
          method: "PATCH",
          body: { ...editable, reason, expected_updated_at: participant.updated_at },
        })
      : await callApi<ParticipantDetail>("/api/participants", {
          method: "POST",
          body: { ...editable, type: formType, code },
        });
    setSaving(false);

    if (result.ok) {
      toast.success("Đã lưu");
      if (props.mode === "edit") props.onSaved();
      else router.push(`/participants/${result.data.id}`);
      return;
    }
    if (result.code === "CODE_TAKEN") setErrors({ code: result.message });
    else if (result.code === "EXPIRED_USE_REINSTATE") setErrors({ valid_to: result.message });
    else setFormError(result.message);
  }

  const text = (field: ParticipantFormField, label: string, options: { required?: boolean; hint?: string; type?: string; disabled?: boolean } = {}) => (
    <FormField id={`p-${field}`} label={label} required={options.required} hint={options.hint} error={errors[field]}>
      {(control) => (
        <Input
          {...control}
          type={options.type ?? "text"}
          disabled={options.disabled || saving}
          value={values[field]}
          onChange={(event) => change(field, event.target.value)}
          onBlur={() => blur(field)}
        />
      )}
    </FormField>
  );

  return (
    <form onSubmit={submit} noValidate className="flex max-w-xl flex-col gap-4">
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 font-medium">Nhận dạng</legend>
        {participant ? (
          <p className="text-sm">
            Loại: <strong>{participant.type}</strong> · Mã: <strong>{participant.code}</strong>
          </p>
        ) : (
          <>
            <FormField id="p-type" label="Loại" required error={errors.type}>
              {(control) => (
                <FilterSelect
                  {...control}
                  value={values.type}
                  placeholder="Chọn loại"
                  options={TYPE_OPTIONS}
                  disabled={saving}
                  onChange={(event) => change("type", event.target.value)}
                />
              )}
            </FormField>
            {text("code", "Mã người tham gia", { required: true, hint: "Chữ và số, không sửa được sau khi lưu" })}
          </>
        )}
        {text("name", "Tên", { required: true })}
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 font-medium">Tư cách</legend>
        <p className="text-sm" aria-live="polite">
          Căn cứ: <strong>{type ? BASIS_BY_TYPE[type] : "—"}</strong>
        </p>
        {text("basis_no", "Số căn cứ", { required: licensed })}
        {text("valid_from", "Ngày bắt đầu hiệu lực", { required: true, type: "date" })}
        {text("valid_to", "Ngày hết hiệu lực", {
          required: licensed,
          type: "date",
          disabled: validToLocked,
          hint: validToLocked ? "Hồ sơ đã hết hiệu lực, hãy dùng Cấp lại" : licensed ? undefined : "Để trống = không giới hạn",
        })}
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 font-medium">Liên hệ</legend>
        {text("contact", "Liên hệ")}
      </fieldset>

      {participant && (
        <FormField id="p-reason" label="Lý do" required error={errors.reason}>
          {(control) => (
            <textarea
              {...control}
              className={TEXTAREA_CLASS}
              disabled={saving}
              value={values.reason}
              onChange={(event) => change("reason", event.target.value)}
            />
          )}
        </FormField>
      )}

      {formError && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {formError}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" disabled={saving} aria-busy={saving}>
          {saving ? "Đang lưu…" : "Lưu"}
        </Button>
        {props.mode === "edit" && (
          <Button type="button" variant="outline" disabled={saving} onClick={props.onCancel}>
            Huỷ
          </Button>
        )}
      </div>
    </form>
  );
}
