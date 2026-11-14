"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FilterSelect } from "@/components/filter-select";
import {
  formatBasis,
  formatValidity,
  ParticipantStatusBadge,
} from "@/components/participants/participant-status-badge";
import { QueryStatus } from "@/components/query-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApiQuery } from "@/lib/api/use-api-query";
import { useT } from "@/lib/i18n/i18n-provider";
import type { ParticipantListItem } from "@/lib/participants/participant-record";
import { PARTICIPANT_STATUSES, PARTICIPANT_TYPES } from "@/lib/participants/participant-rules";
import { useDebouncedValue } from "@/lib/use-debounced-value";

/**
 * SCR-participant-list R2/R3: type (E03) and effective-status (E04) filters, code / name search
 * with a short delay (E05), and the table (E06-E12). Data: GET /api/participants (no contact).
 */
export function ParticipantList() {
  const t = useT();
  const typeOptions = PARTICIPANT_TYPES.map((type) => ({ value: type, label: t(`enums.participantType.${type}`) }));
  const statusOptions = PARTICIPANT_STATUSES.map((status) => ({
    value: status,
    label: t(`enums.participantStatus.${status}`),
  }));
  const router = useRouter();
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const q = useDebouncedValue(search.trim());

  const params = new URLSearchParams();
  if (type) params.set("type", type);
  if (status) params.set("status", status);
  if (q) params.set("q", q);
  const query = useApiQuery<ParticipantListItem[]>(`/api/participants?${params.toString()}`);
  // Only the current filter's own result is listed (never stale rows next to an error).
  const rows = query.loading || query.error ? [] : (query.data ?? []);
  const hasFilter = type !== "" || status !== "" || search !== "";

  function clearFilters() {
    setType("");
    setStatus("");
    setSearch("");
  }

  return (
    <div className="flex flex-col gap-4">
      <div role="search" aria-label={t("participants.filterAria")} className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filter-type">{t("participants.type")}</Label>
          <FilterSelect
            id="filter-type"
            value={type}
            placeholder={t("common.all")}
            options={typeOptions}
            onChange={(event) => setType(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filter-status">{t("common.status")}</Label>
          <FilterSelect
            id="filter-status"
            value={status}
            placeholder={t("common.all")}
            options={statusOptions}
            onChange={(event) => setStatus(event.target.value)}
          />
        </div>
        <div className="flex min-w-56 flex-1 flex-col gap-1.5">
          <Label htmlFor="filter-q">{t("participants.searchLabel")}</Label>
          <Input
            id="filter-q"
            type="search"
            value={search}
            maxLength={100}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      <QueryStatus
        loading={query.loading}
        error={query.error}
        isEmpty={rows.length === 0}
        emptyText={t("participants.emptyFiltered")}
        onRetry={query.reload}
        emptyAction={
          hasFilter && (
            <Button variant="outline" size="sm" onClick={clearFilters}>
              {t("common.clearFilters")}
            </Button>
          )
        }
      />
      {rows.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("participants.code")}</TableHead>
              <TableHead>{t("participants.name")}</TableHead>
              <TableHead>{t("participants.type")}</TableHead>
              <TableHead>{t("participants.basis")}</TableHead>
              <TableHead>{t("common.status")}</TableHead>
              <TableHead>{t("participants.validityRange")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id} className="cursor-pointer" onClick={() => router.push(`/participants/${row.id}`)}>
                <TableCell>
                  <Link
                    href={`/participants/${row.id}`}
                    className="rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {row.code}
                  </Link>
                </TableCell>
                <TableCell>{row.name}</TableCell>
                <TableCell>{t(`enums.participantType.${row.type}`)}</TableCell>
                <TableCell>{formatBasis(t, row.basis, row.basis_no)}</TableCell>
                <TableCell>
                  <ParticipantStatusBadge status={row.effective_status} />
                </TableCell>
                <TableCell>{formatValidity(t, row.valid_from, row.valid_to)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
