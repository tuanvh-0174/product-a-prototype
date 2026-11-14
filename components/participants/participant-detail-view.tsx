"use client";

import { useState } from "react";
import { MockBadge } from "@/components/mock-badge";
import { ParticipantForm } from "@/components/participants/participant-form";
import { ParticipantStatusDialog } from "@/components/participants/participant-status-dialog";
import {
  formatBasis,
  formatValidity,
  ParticipantStatusBadge,
} from "@/components/participants/participant-status-badge";
import { QueryStatus } from "@/components/query-status";
import { Button } from "@/components/ui/button";
import { useApiQuery } from "@/lib/api/use-api-query";
import { useT } from "@/lib/i18n/i18n-provider";
import type { ParticipantDetail } from "@/lib/participants/participant-record";
import { ACTIONS_BY_STATUS, type StatusAction } from "@/lib/participants/participant-rules";

type Props = { id: string; canWrite: boolean };

/**
 * SCR-participant-detail in view / edit mode (GET /api/participants/{id}). Read-only roles
 * see no write control (FR-301); `contact` is shown only when the API returned it (DEC-001).
 * ROLE-005: Edit (A4) and the status buttons valid for the effective status (DEC-002, A5).
 */
export function ParticipantDetailView({ id, canWrite }: Props) {
  const t = useT();
  const query = useApiQuery<ParticipantDetail>(`/api/participants/${id}`);
  const [editing, setEditing] = useState(false);
  const [action, setAction] = useState<StatusAction | null>(null);
  const participant = query.data;

  if (!participant) {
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

  const status = participant.effective_status;
  const actions = canWrite && status ? ACTIONS_BY_STATUS[status] : [];
  const notYetValid = participant.reference_date !== null && participant.valid_from > participant.reference_date;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-lg font-semibold">
          {participant.code} {participant.name}
        </h1>
        <ParticipantStatusBadge status={status} />
        <MockBadge />
      </div>
      {query.error && <QueryStatus loading={false} error={query.error} isEmpty={false} emptyText="" onRetry={query.reload} />}

      {editing ? (
        <ParticipantForm
          key={participant.updated_at}
          mode="edit"
          participant={participant}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            query.reload();
          }}
        />
      ) : (
        <>
          <dl className="grid max-w-2xl gap-x-4 gap-y-2 text-sm sm:grid-cols-[12rem_1fr]">
            <Item label={t("participants.type")} value={t(`enums.participantType.${participant.type}`)} />
            <Item label={t("participants.basis")} value={formatBasis(t, participant.basis, participant.basis_no)} />
            <Item
              label={t("participants.validity")}
              value={formatValidity(t, participant.valid_from, participant.valid_to)}
            />
            {notYetValid && (
              <Item
                label={t("participants.note")}
                value={t("participants.validFromNote", { date: participant.valid_from })}
              />
            )}
            <Item label={t("participants.storedStatus")} value={t(`enums.participantStatus.${participant.status}`)} />
            <Item label={t("participants.referenceDate")} value={participant.reference_date ?? "—"} />
            {"contact" in participant && <Item label={t("participants.contact")} value={participant.contact ?? "—"} />}
            <Item label={t("participants.lastReason")} value={participant.last_reason ?? "—"} />
          </dl>
          {canWrite && (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => setEditing(true)}>
                {t("participants.edit")}
              </Button>
              {actions.map((candidate) => (
                <Button
                  key={candidate}
                  variant={candidate === "expire" ? "destructive" : "secondary"}
                  onClick={() => setAction(candidate)}
                >
                  {t(`participants.actions.${candidate}`)}
                </Button>
              ))}
            </div>
          )}
        </>
      )}

      {canWrite && (
        <ParticipantStatusDialog
          participant={participant}
          action={action}
          onClose={() => setAction(null)}
          onDone={() => {
            setAction(null);
            query.reload();
          }}
        />
      )}
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </>
  );
}
