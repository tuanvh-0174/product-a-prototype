"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ParticipantStatusBadge, formatBasis } from "@/components/participants/participant-status-badge";
import { QueryStatus } from "@/components/query-status";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useApiQuery } from "@/lib/api/use-api-query";
import type { ExpiringItem, ExpiringResult } from "@/lib/participants/participant-record";
import { EXPIRY_DAYS_DEFAULT, expiringQuerySchema } from "@/lib/validation/participant-schemas";

/**
 * SCR-expiry-warning body (GET /api/participants/expiring, A6): reference date, N, total
 * (E02/E03/E05), "Sắp hết hạn" table (E06) and, when E04 is on, "Vừa hết hạn" (E11).
 * N is applied on blur / Enter only when valid (1-180 integer); otherwise the field shows
 * the error and the previous result stays (FR-352). Rows open the profile (FR-353).
 */
export function ExpiringList() {
  const [daysInput, setDaysInput] = useState(String(EXPIRY_DAYS_DEFAULT));
  const [days, setDays] = useState(EXPIRY_DAYS_DEFAULT);
  const [daysError, setDaysError] = useState<string | undefined>();
  const [includeExpired, setIncludeExpired] = useState(false);
  const query = useApiQuery<ExpiringResult>(
    `/api/participants/expiring?days=${days}&includeExpired=${includeExpired}`,
  );
  const result = query.loading || query.error ? null : query.data;

  function applyDays() {
    const parsed = expiringQuerySchema.shape.days.safeParse(daysInput.trim());
    if (!parsed.success) {
      setDaysError(parsed.error.issues[0]?.message);
      return;
    }
    setDaysError(undefined);
    setDays(parsed.data);
  }

  const total = result ? result.upcoming.length + (includeExpired ? result.expired.length : 0) : 0;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="expiry-days">Số ngày cảnh báo (N)</Label>
          <Input
            id="expiry-days"
            inputMode="numeric"
            className="w-28"
            value={daysInput}
            aria-invalid={daysError ? true : undefined}
            aria-describedby={daysError ? "expiry-days-error" : undefined}
            onChange={(event) => setDaysInput(event.target.value)}
            onBlur={applyDays}
            onKeyDown={(event) => event.key === "Enter" && applyDays()}
          />
        </div>
        <label className="flex items-center gap-2 pb-1.5 text-sm">
          <input type="checkbox" checked={includeExpired} onChange={(event) => setIncludeExpired(event.target.checked)} />
          Gồm hồ sơ vừa hết hạn
        </label>
      </div>
      {daysError && (
        <p id="expiry-days-error" role="alert" className="text-sm text-destructive">
          {daysError}
        </p>
      )}

      {result && (
        <p className="text-sm" aria-live="polite">
          Ngày tham chiếu: <strong>{result.reference_date}</strong> · N = <strong>{result.days}</strong> · Tổng số:{" "}
          <strong>{total}</strong>
        </p>
      )}
      <QueryStatus loading={query.loading} error={query.error} isEmpty={false} emptyText="" onRetry={query.reload} />

      {result && (
        <>
          <ExpiringGroup
            title="Sắp hết hạn"
            rows={result.upcoming}
            emptyText={`Không có hồ sơ sắp hết hạn trong ${result.days} ngày (ngày tham chiếu ${result.reference_date})`}
            dayLabel={(row) => `còn ${row.days_left} ngày`}
          />
          {includeExpired && (
            <ExpiringGroup
              title="Vừa hết hạn"
              rows={result.expired}
              emptyText={`Không có hồ sơ hết hạn trong ${result.days} ngày gần nhất`}
              dayLabel={(row) => (row.days_left === 0 ? "hết hạn hôm nay" : `đã quá ${-row.days_left} ngày`)}
            />
          )}
        </>
      )}
    </div>
  );
}

type GroupProps = {
  title: string;
  rows: ExpiringItem[];
  emptyText: string;
  dayLabel: (row: ExpiringItem) => string;
};

function ExpiringGroup({ title, rows, emptyText, dayLabel }: GroupProps) {
  const router = useRouter();
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className="font-medium">
        {title} ({rows.length})
      </h2>
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyText}</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mã</TableHead>
              <TableHead>Tên</TableHead>
              <TableHead>Loại</TableHead>
              <TableHead>Căn cứ</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead>Ngày hết hiệu lực</TableHead>
              <TableHead>Số ngày</TableHead>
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
                <TableCell>{row.valid_to}</TableCell>
                <TableCell>{dayLabel(row)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
