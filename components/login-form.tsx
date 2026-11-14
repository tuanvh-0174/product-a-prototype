"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { readApiErrorMessage } from "@/lib/api/read-api-error-message";
import { loginSchema, type LoginInput } from "@/lib/validation/login-schema";

type Field = keyof LoginInput;
type FieldErrors = Partial<Record<Field, string>>;

const RETRY_MESSAGE = "Không đăng nhập được, hãy thử lại";

/** SCR-Login form: E01 email, E02 password, E03 submit, E04 error alert. */
export function LoginForm() {
  const [values, setValues] = useState<LoginInput>({ email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const alertRef = useRef<HTMLParagraphElement>(null);

  // Move focus to the error so keyboard and screen-reader users land on it.
  useEffect(() => {
    if (formError) alertRef.current?.focus();
  }, [formError]);

  function change(field: Field, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setFieldErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
  }

  function checkEmailFormat() {
    if (!values.email.trim()) return; // "required" is reported on submit only
    const result = loginSchema.shape.email.safeParse(values.email);
    if (!result.success) {
      setFieldErrors((current) => ({ ...current, email: result.error.issues[0]?.message }));
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      setFieldErrors(firstIssuePerField(parsed.error.issues));
      return;
    }

    setSubmitting(true);
    setFormError(null);
    const errorMessage = await postLogin(parsed.data);
    if (errorMessage === null) {
      // Full navigation so the home page renders with the new session cookie.
      window.location.replace("/");
      return;
    }
    setSubmitting(false);
    setFormError(errorMessage);
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <FormField
        field="email"
        label="Email"
        type="email"
        autoComplete="email"
        autoFocus
        value={values.email}
        error={fieldErrors.email}
        onChange={change}
        onBlur={checkEmailFormat}
      />
      <FormField
        field="password"
        label="Mật khẩu"
        type="password"
        autoComplete="current-password"
        value={values.password}
        error={fieldErrors.password}
        onChange={change}
      />
      {formError && (
        <p
          ref={alertRef}
          role="alert"
          tabIndex={-1}
          className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive outline-none"
        >
          {formError}
        </p>
      )}
      <Button type="submit" disabled={submitting} aria-busy={submitting}>
        {submitting ? "Đang đăng nhập…" : "Đăng nhập"}
      </Button>
    </form>
  );
}

type FormFieldProps = {
  field: Field;
  label: string;
  type: "email" | "password";
  autoComplete: string;
  autoFocus?: boolean;
  value: string;
  error?: string;
  onChange: (field: Field, value: string) => void;
  onBlur?: () => void;
};

function FormField({ field, label, error, onChange, ...inputProps }: FormFieldProps) {
  const errorId = `${field}-error`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={field}>{label}</Label>
      <Input
        id={field}
        name={field}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(field, event.target.value)}
        {...inputProps}
      />
      {error && (
        <p id={errorId} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function firstIssuePerField(issues: { path: PropertyKey[]; message: string }[]): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of issues) {
    const field = issue.path[0];
    if ((field === "email" || field === "password") && !errors[field]) {
      errors[field] = issue.message;
    }
  }
  return errors;
}

/** Returns null on success, otherwise the message to show in E04. */
async function postLogin(input: LoginInput): Promise<string | null> {
  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (response.ok) return null;
    const body: unknown = await response.json().catch(() => null);
    return readApiErrorMessage(body) ?? RETRY_MESSAGE;
  } catch {
    return RETRY_MESSAGE;
  }
}
