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
import type { ParticipantListItem } from "@/lib/participants/participant-record";
import { PARTICIPANT_STATUSES, PARTICIPANT_TYPES } from "@/lib/participants/participant-rules";
import { useDebouncedValue } from "@/lib/use-debounced-value";

const TYPE_OPTIONS = PARTICIPANT_TYPES.map((type) => ({ value: type, label: type }));
const STATUS_OPTIONS = PARTICIPANT_STATUSES.map((status) => ({ value: status, label: status }));

/**
 * SCR-participant-list R2/R3: type (E03) and effective-status (E04) filters, code / name search
 * with a short delay (E05), and the table (E06-E12). Data: GET /api/participants (no contact).
 */
export function ParticipantList() {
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
      <div role="search" aria-label="Lọc người tham gia" className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filter-type">Loại</Label>
          <FilterSelect
            id="filter-type"
            value={type}
            placeholder="Tất cả"
            options={TYPE_OPTIONS}
            onChange={(event) => setType(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filter-status">Trạng thái</Label>
          <FilterSelect
            id="filter-status"
            value={status}
            placeholder="Tất cả"
            options={STATUS_OPTIONS}
            onChange={(event) => setStatus(event.target.value)}
          />
        </div>
        <div className="flex min-w-56 flex-1 flex-col gap-1.5">
          <Label htmlFor="filter-q">Tìm mã / tên</Label>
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
        emptyText="Không có người tham gia phù hợp bộ lọc"
        onRetry={query.reload}
        emptyAction={
          hasFilter && (
            <Button variant="outline" size="sm" onClick={clearFilters}>
              Xoá bộ lọc
            </Button>
          )
        }
      />
      {rows.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mã</TableHead>
              <TableHead>Tên</TableHead>
              <TableHead>Loại</TableHead>
              <TableHead>Căn cứ</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Hiệu lực từ – đến</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id} className="cursor-pointer" onClick={() => router.push(`/participants/${row.id}`)}>
                <TableCell>
                  <Link href={`/participants/${row.id}`} className="font-medium underline-offset-4 hover:underline">
                    {row.code}
                  </Link>
                </TableCell>
                <TableCell>{row.name}</TableCell>
                <TableCell>{row.type}</TableCell>
                <TableCell>{formatBasis(row.basis, row.basis_no)}</TableCell>
                <TableCell>
                  <ParticipantStatusBadge status={row.effective_status} />
                </TableCell>
                <TableCell>{formatValidity(row.valid_from, row.valid_to)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
