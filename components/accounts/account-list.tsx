"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AccountCreateDialog } from "@/components/accounts/account-create-dialog";
import { RoleStatusTag } from "@/components/accounts/role-status-tag";
import { FilterSelect } from "@/components/filter-select";
import { QueryStatus } from "@/components/query-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { AccountSummary } from "@/lib/accounts/account-record";
import { useApiQuery } from "@/lib/api/use-api-query";
import { ROLE_CODES } from "@/lib/auth/role-menu";
import { useT } from "@/lib/i18n/i18n-provider";
import { useDebouncedValue } from "@/lib/use-debounced-value";

/**
 * SCR-AccountList body: search by name / email (E01), role filter (E02), the create button
 * for ROLE-007 only (E03, FR-405), and the account table (E04/E05). Data: GET /api/accounts.
 */
export function AccountList({ canCreate }: { canCreate: boolean }) {
  const t = useT();
  const roleOptions = ROLE_CODES.map((code) => ({ value: code, label: `${code} ${t(`roles.${code}`)}` }));
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const q = useDebouncedValue(search.trim());

  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (role) params.set("role", role);
  const query = useApiQuery<AccountSummary[]>(`/api/accounts?${params.toString()}`);
  // Only the current filter's own result is listed (never stale rows next to an error).
  const accounts = query.loading || query.error ? [] : (query.data ?? []);
  const hasFilter = search !== "" || role !== "";

  function clearFilters() {
    setSearch("");
    setRole("");
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex min-w-56 flex-1 flex-col gap-1.5">
          <Label htmlFor="account-search">{t("accounts.searchLabel")}</Label>
          <Input
            id="account-search"
            type="search"
            value={search}
            maxLength={100}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="account-role">{t("accounts.roleFilter")}</Label>
          <FilterSelect
            id="account-role"
            value={role}
            placeholder={t("common.all")}
            options={roleOptions}
            onChange={(event) => setRole(event.target.value)}
          />
        </div>
        {canCreate && <AccountCreateDialog />}
      </div>

      <QueryStatus
        loading={query.loading}
        error={query.error}
        isEmpty={accounts.length === 0}
        emptyText={t("accounts.empty")}
        onRetry={query.reload}
        emptyAction={
          hasFilter && (
            <Button variant="outline" size="sm" onClick={clearFilters}>
              {t("common.clearFilters")}
            </Button>
          )
        }
      />
      {accounts.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("accounts.displayName")}</TableHead>
              <TableHead>{t("auth.email")}</TableHead>
              <TableHead>{t("accounts.rolesWithStatus")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {accounts.map((account) => (
              <TableRow
                key={account.id}
                className="cursor-pointer"
                onClick={() => router.push(`/accounts/${account.id}`)}
              >
                <TableCell>
                  <Link href={`/accounts/${account.id}`} className="font-medium underline-offset-4 hover:underline">
                    {account.displayName}
                  </Link>
                </TableCell>
                <TableCell>{account.email}</TableCell>
                <TableCell>
                  {account.roles.length === 0 ? (
                    <span className="text-muted-foreground">—</span>
                  ) : (
                    <ul className="flex flex-wrap gap-1">
                      {account.roles.map((r) => (
                        <li key={r.code}>
                          <RoleStatusTag code={r.code} status={r.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
