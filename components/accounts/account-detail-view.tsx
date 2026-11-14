"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AccountRoleTable } from "@/components/accounts/account-role-table";
import { FormField } from "@/components/form-field";
import { QueryStatus } from "@/components/query-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AccountDetail } from "@/lib/accounts/account-record";
import { callApi } from "@/lib/api/call-api";
import { useErrorText, type ErrorRef } from "@/lib/api/use-error-text";
import { useApiQuery } from "@/lib/api/use-api-query";
import { useT } from "@/lib/i18n/i18n-provider";
import { issueMessage } from "@/lib/i18n/zod-issue-message";
import { updateAccountSchema } from "@/lib/validation/account-schemas";

/**
 * SCR-AccountDetail body (GET /api/accounts/{id}): email (read only), display name (A9,
 * editable by ROLE-007 only) and the role table. ROLE-009 gets the read-only view (FR-405).
 */
export function AccountDetailView({ id }: { id: string }) {
  const t = useT();
  const query = useApiQuery<AccountDetail>(`/api/accounts/${id}`);
  const account = query.data;

  if (!account) {
    return (
      <QueryStatus
        loading={query.loading}
        error={query.error}
        isEmpty={false}
        emptyText=""
        onRetry={query.errorStatus === 404 ? undefined : query.reload}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {query.error && <QueryStatus loading={false} error={query.error} isEmpty={false} emptyText="" onRetry={query.reload} />}
      <section aria-labelledby="profile-title" className="flex flex-col gap-3">
        <h2 id="profile-title" className="font-medium">
          {t("accounts.profileTitle")}
        </h2>
        <dl className="grid gap-1 text-sm sm:grid-cols-[10rem_1fr]">
          <dt className="text-muted-foreground">{t("auth.email")}</dt>
          <dd>{account.email}</dd>
          {!account.canEdit && (
            <>
              <dt className="text-muted-foreground">{t("accounts.displayName")}</dt>
              <dd>{account.displayName}</dd>
            </>
          )}
        </dl>
        {account.canEdit && <DisplayNameForm key={account.displayName} account={account} onSaved={query.reload} />}
      </section>
      <AccountRoleTable account={account} onChanged={query.reload} />
    </div>
  );
}

function DisplayNameForm({ account, onSaved }: { account: AccountDetail; onSaved: () => void }) {
  const t = useT();
  const errorText = useErrorText();
  const [name, setName] = useState(account.displayName);
  const [error, setError] = useState<ErrorRef | undefined>();
  const [saving, setSaving] = useState(false);
  const changed = name.trim() !== account.displayName;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = updateAccountSchema.safeParse({ displayName: name });
    if (!parsed.success) {
      setError(issueMessage(parsed.error.issues[0]));
      return;
    }
    setSaving(true);
    const result = await callApi(`/api/accounts/${account.id}`, { method: "PATCH", body: parsed.data });
    setSaving(false);
    if (!result.ok) {
      setError(result);
      return;
    }
    toast.success(t("common.saved"));
    onSaved();
  }

  return (
    <form onSubmit={submit} noValidate className="flex max-w-md flex-col gap-2">
      <FormField id="display-name" label={t("accounts.displayName")} required error={errorText(error)}>
        {(field) => (
          <Input
            {...field}
            value={name}
            maxLength={100}
            onChange={(event) => {
              setName(event.target.value);
              setError(undefined);
            }}
          />
        )}
      </FormField>
      <Button type="submit" className="self-start" disabled={!changed || saving} aria-busy={saving}>
        {saving ? t("common.saving") : t("common.save")}
      </Button>
    </form>
  );
}
