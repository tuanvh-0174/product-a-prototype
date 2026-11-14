"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { RoleStatusTag } from "@/components/accounts/role-status-tag";
import { FilterSelect } from "@/components/filter-select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SELF_ROLE_CHANGE_MESSAGE, type AccountDetail, type AccountRole } from "@/lib/accounts/account-record";
import { callApi } from "@/lib/api/call-api";
import { ROLE_CODES, ROLE_LABELS } from "@/lib/auth/role-menu";

const ROLE_OPTIONS = ROLE_CODES.map((code) => ({ value: code, label: `${code} ${ROLE_LABELS[code]}` }));

type Props = { account: AccountDetail; onChanged: () => void };

/**
 * SCR-AccountDetail R3: role rows (E04) with Đình chỉ / Mở lại (E05/E06, A7) and the grant
 * form (E07/E08, A6). Write controls exist only for ROLE-007 (`canEdit`, FR-405); on the
 * caller's own account they are disabled with the BR-004 note. The API enforces both rules.
 */
export function AccountRoleTable({ account, onChanged }: Props) {
  const [pending, setPending] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [newRole, setNewRole] = useState("");
  const locked = account.isSelf || pending !== null;

  async function run(key: string, path: string, method: "POST" | "PATCH", body: unknown) {
    setPending(key);
    setMessage(null);
    const result = await callApi(path, { method, body });
    setPending(null);
    if (!result.ok) {
      setMessage(result.message);
      return false;
    }
    toast.success("Đã lưu");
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
      setMessage("Hãy chọn vai trò");
      return;
    }
    if (await run("grant", `/api/accounts/${account.id}/roles`, "POST", { roleCode: newRole })) setNewRole("");
  }

  return (
    <section aria-labelledby="roles-title" className="flex flex-col gap-3">
      <h2 id="roles-title" className="font-medium">
        Vai trò
      </h2>
      {account.canEdit && account.isSelf && (
        <p className="text-sm text-muted-foreground">{SELF_ROLE_CHANGE_MESSAGE} (đây là tài khoản của bạn).</p>
      )}
      {message && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {message}
        </p>
      )}

      {account.roles.length === 0 ? (
        <p className="text-sm text-muted-foreground">Tài khoản chưa có vai trò nào</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Vai trò</TableHead>
              <TableHead>Trạng thái</TableHead>
              {account.canEdit && <TableHead>Thao tác</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {account.roles.map((role) => (
              <TableRow key={role.code}>
                <TableCell>
                  {role.code} {role.label}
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
                      {role.status === "付与" ? "Đình chỉ" : "Mở lại"}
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
            <Label htmlFor="grant-role">Cấp vai trò mới</Label>
            <FilterSelect
              id="grant-role"
              value={newRole}
              placeholder="Chọn vai trò"
              options={ROLE_OPTIONS}
              disabled={locked}
              onChange={(event) => setNewRole(event.target.value)}
            />
          </div>
          <Button type="submit" disabled={locked || !newRole} aria-busy={pending === "grant"}>
            Cấp vai trò
          </Button>
        </form>
      )}
    </section>
  );
}
