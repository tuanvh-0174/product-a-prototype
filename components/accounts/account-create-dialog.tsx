"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { callApi } from "@/lib/api/call-api";
import { useErrorText, type ErrorRef } from "@/lib/api/use-error-text";
import { useT } from "@/lib/i18n/i18n-provider";
import { issueMessage } from "@/lib/i18n/zod-issue-message";
import { createAccountSchema, type CreateAccountInput } from "@/lib/validation/account-schemas";

type Field = keyof CreateAccountInput;
type FieldErrors = Partial<Record<Field, ErrorRef>>;

const EMPTY: CreateAccountInput = { email: "", displayName: "", password: "" };

/**
 * SCR-AccountList E03 + E06 (ROLE-007 only): create-account dialog → POST /api/accounts (A8).
 * Success → the new account's detail page. Duplicate email → error under the email field.
 * Base UI's dialog keeps focus inside and returns it to the trigger on close; Esc closes.
 */
export function AccountCreateDialog() {
  const t = useT();
  const errorText = useErrorText();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<CreateAccountInput>(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<ErrorRef | null>(null);
  const [saving, setSaving] = useState(false);

  function change(field: Field, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setFormError(null);
  }

  function openChange(next: boolean) {
    if (saving) return;
    setOpen(next);
    if (!next) {
      setValues(EMPTY);
      setErrors({});
      setFormError(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = createAccountSchema.safeParse(values);
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as Field;
        next[field] ??= issueMessage(issue);
      }
      setErrors(next);
      return;
    }

    setSaving(true);
    const result = await callApi<{ id: string }>("/api/accounts", { method: "POST", body: parsed.data });
    if (result.ok) {
      router.push(`/accounts/${result.data.id}`);
      return;
    }
    setSaving(false);
    if (result.code === "EMAIL_TAKEN") setErrors({ email: result });
    else setFormError(result);
  }

  return (
    <Dialog open={open} onOpenChange={openChange}>
      <DialogTrigger render={<Button />}>{t("accounts.createButton")}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("accounts.createButton")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <FormField id="new-email" label={t("auth.email")} required error={errorText(errors.email)}>
            {(field) => (
              <Input
                {...field}
                type="email"
                autoComplete="off"
                value={values.email}
                onChange={(event) => change("email", event.target.value)}
              />
            )}
          </FormField>
          <FormField id="new-display-name" label={t("accounts.displayName")} required error={errorText(errors.displayName)}>
            {(field) => (
              <Input
                {...field}
                value={values.displayName}
                onChange={(event) => change("displayName", event.target.value)}
              />
            )}
          </FormField>
          <FormField id="new-password" label={t("accounts.initialPassword")} required error={errorText(errors.password)}>
            {(field) => (
              <Input
                {...field}
                type="password"
                autoComplete="new-password"
                value={values.password}
                onChange={(event) => change("password", event.target.value)}
              />
            )}
          </FormField>
          {formError && (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {errorText(formError)}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={() => openChange(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={saving} aria-busy={saving}>
              {saving ? t("common.saving") : t("common.save")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
