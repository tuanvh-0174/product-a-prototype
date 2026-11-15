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
  /** Extra text under the control (e.g. "leave empty = no limit"). */
  hint?: string;
  children: (control: FieldControlProps) => ReactNode;
};

/** Label + control + per-field error, wired with aria-invalid / aria-describedby (FR-303). */
export function FormField({ id, label, error, required, hint, children }: FormFieldProps) {
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  // One fixed-height message row: the error replaces the hint, so showing an error on blur never
  // pushes the controls below it (a moving Save button loses the click that caused the blur).
  const describedBy = error ? errorId : hint ? hintId : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </Label>
      {children({ id, name: id, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy })}
      <div className="min-h-5">
        {error ? (
          <p id={errorId} className="text-sm text-destructive">
            {error}
          </p>
        ) : hint ? (
          <p id={hintId} className="text-xs/5 text-muted-foreground">
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}
