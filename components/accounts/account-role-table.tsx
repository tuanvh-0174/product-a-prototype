"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { RoleStatusTag } from "@/components/accounts/role-status-tag";
import { FilterSelect } from "@/components/filter-select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { AccountDetail, AccountRole } from "@/lib/accounts/account-record";
import { callApi } from "@/lib/api/call-api";
import { useErrorText, type ErrorRef } from "@/lib/api/use-error-text";
import { ROLE_CODES } from "@/lib/auth/role-menu";
import { useT } from "@/lib/i18n/i18n-provider";

type Props = { account: AccountDetail; onChanged: () => void };

/**
 * SCR-AccountDetail R3: role rows (E04) with suspend / reopen buttons (E05/E06, A7) and the grant
 * form (E07/E08, A6). Write controls exist only for ROLE-007 (`canEdit`, FR-405); on the
 * caller's own account they are disabled with the BR-004 note. The API enforces both rules.
 */
export function AccountRoleTable({ account, onChanged }: Props) {
  const t = useT();
  const errorText = useErrorText();
  const roleOptions = ROLE_CODES.map((code) => ({ value: code, label: `${code} ${t(`roles.${code}`)}` }));
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState<ErrorRef | null>(null);
  const [newRole, setNewRole] = useState("");
  const locked = account.isSelf || pending !== null;

  async function run(key: string, path: string, method: "POST" | "PATCH", body: unknown) {
    setPending(key);
    setMessage(null);
    const result = await callApi(path, { method, body });
    setPending(null);
    if (!result.ok) {
      setMessage(result);
      return false;
    }
    toast.success(t("common.saved"));
    onChanged();
    return true;
  }

  function toggle(role: AccountRole) {
    const status = role.status === "付与" ? "停止" : "付与";
    void run(role.code, `/api/accounts/${account.id}/roles/${role.code}`, "PATCH", { status });
  }

  async function grant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newRole) {
      setMessage({ key: "accounts.pickRole" });
      return;
    }
    if (await run("grant", `/api/accounts/${account.id}/roles`, "POST", { roleCode: newRole })) setNewRole("");
  }

  return (
    <section aria-labelledby="roles-title" className="flex flex-col gap-3">
      <h2 id="roles-title" className="font-medium">
        {t("accounts.rolesTitle")}
      </h2>
      {account.canEdit && account.isSelf && (
        <p className="text-sm text-muted-foreground">
          {t("accounts.selfNote", { message: t("apiErrors.SELF_ROLE_CHANGE") })}
        </p>
      )}
      {message && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errorText(message)}
        </p>
      )}

      {account.roles.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("accounts.noRoles")}</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("accounts.rolesTitle")}</TableHead>
              <TableHead>{t("common.status")}</TableHead>
              {account.canEdit && <TableHead>{t("accounts.colActions")}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {account.roles.map((role) => (
              <TableRow key={role.code}>
                <TableCell>
                  {role.code} {t(`roles.${role.code}`)}
                </TableCell>
                <TableCell>
                  <RoleStatusTag code={role.code} status={role.status} />
                </TableCell>
                {account.canEdit && (
                  <TableCell>
                    <Button
                      variant={role.status === "付与" ? "destructive" : "outline"}
                      size="sm"
                      disabled={locked}
                      aria-busy={pending === role.code}
                      onClick={() => toggle(role)}
                    >
                      {role.status === "付与" ? t("accounts.suspend") : t("accounts.reopen")}
                      <span className="sr-only"> {role.code}</span>
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {account.canEdit && (
        <form onSubmit={grant} className="flex flex-wrap items-end gap-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="grant-role">{t("accounts.grantLabel")}</Label>
            <FilterSelect
              id="grant-role"
              value={newRole}
              placeholder={t("accounts.grantPlaceholder")}
              options={roleOptions}
              disabled={locked}
              onChange={(event) => setNewRole(event.target.value)}
            />
          </div>
          <Button type="submit" disabled={locked || !newRole} aria-busy={pending === "grant"}>
            {t("accounts.grantButton")}
          </Button>
        </form>
      )}
    </section>
  );
}
