"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseApiFailure, readLocaleCookie } from "@/lib/api/call-api";
import { useErrorText, type ErrorRef } from "@/lib/api/use-error-text";
import { useT } from "@/lib/i18n/i18n-provider";
import { issueMessage } from "@/lib/i18n/zod-issue-message";
import { loginSchema, type LoginInput } from "@/lib/validation/login-schema";

type Field = keyof LoginInput;
type FieldErrors = Partial<Record<Field, ErrorRef>>;

/** SCR-Login form: E01 email, E02 password, E03 submit, E04 error alert. */
export function LoginForm() {
  const t = useT();
  const errorText = useErrorText();
  const [values, setValues] = useState<LoginInput>({ email: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<ErrorRef | null>(null);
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
      setFieldErrors((current) => ({ ...current, email: issueMessage(result.error.issues[0]) }));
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
    const failure = await postLogin(parsed.data);
    if (failure === null) {
      // Full navigation so the home page renders with the new session cookie.
      window.location.replace("/");
      return;
    }
    setSubmitting(false);
    setFormError(failure);
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <FormField
        field="email"
        label={t("auth.email")}
        type="email"
        autoComplete="email"
        autoFocus
        value={values.email}
        error={errorText(fieldErrors.email)}
        onChange={change}
        onBlur={checkEmailFormat}
      />
      <FormField
        field="password"
        label={t("auth.password")}
        type="password"
        autoComplete="current-password"
        value={values.password}
        error={errorText(fieldErrors.password)}
        onChange={change}
      />
      {formError && (
        <p
          ref={alertRef}
          role="alert"
          tabIndex={-1}
          className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive outline-none"
        >
          {errorText(formError)}
        </p>
      )}
      <Button type="submit" disabled={submitting} aria-busy={submitting}>
        {submitting ? t("auth.submitting") : t("auth.submit")}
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
      errors[field] = issueMessage(issue);
    }
  }
  return errors;
}

const UNAVAILABLE: ErrorRef = { key: "apiErrors.AUTH_UNAVAILABLE" };

/**
 * Returns null on success, otherwise what E04 shows. Plain fetch, not `callApi`: a wrong
 * password is a 401, which `callApi` would answer by reloading /login.
 */
async function postLogin(input: LoginInput): Promise<ErrorRef | null> {
  const locale = readLocaleCookie();
  try {
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (response.ok) return null;
    const body: unknown = await response.json().catch(() => null);
    const failure = parseApiFailure(response.status, body, locale);
    return failure.message ? failure : UNAVAILABLE;
  } catch {
    return UNAVAILABLE;
  }
}
