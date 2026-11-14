import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";

/** Props a form control needs so its label and error message are announced with it. */
export type FieldControlProps = {
  id: string;
  name: string;
  "aria-invalid": true | undefined;
  "aria-describedby": string | undefined;
};

type FormFieldProps = {
  id: string;
  label: string;
  error?: string;
  /** Shows a "*" after the label (the requirement itself is still validated by zod). */
  required?: boolean;
  /** Extra text under the control (e.g. "để trống = không giới hạn"). */
  hint?: string;
  children: (control: FieldControlProps) => ReactNode;
};

/** Label + control + per-field error, wired with aria-invalid / aria-describedby (FR-303). */
export function FormField({ id, label, error, required, hint, children }: FormFieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </Label>
      {children({ id, name: id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      {hint && (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
