"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { callApi } from "@/lib/api/call-api";
import { useErrorText, type ErrorRef } from "@/lib/api/use-error-text";
import { useT } from "@/lib/i18n/i18n-provider";
import type { ParticipantDetail } from "@/lib/participants/participant-record";
import { ACTION_TARGET, type StatusAction } from "@/lib/participants/participant-rules";

type Props = {
  participant: ParticipantDetail;
  /** The action being confirmed; null = dialog closed. */
  action: StatusAction | null;
  onClose: () => void;
  onDone: () => void;
};

/**
 * SCR-participant-detail R4: confirms a status change (A5 · POST /api/participants/{id}/status).
 * Reason is required (BR-007); reinstate also asks for a new end date after D (B14).
 * The loaded updated_at goes along for the optimistic lock (FR-403).
 */
export function ParticipantStatusDialog({ participant, action, onClose, onDone }: Props) {
  const t = useT();
  const errorText = useErrorText();
  const [reason, setReason] = useState("");
  const [validTo, setValidTo] = useState("");
  const [errors, setErrors] = useState<{ reason?: ErrorRef; valid_to?: ErrorRef; form?: ErrorRef }>({});
  const [saving, setSaving] = useState(false);

  function close() {
    if (saving) return;
    setReason("");
    setValidTo("");
    setErrors({});
    onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!action) return;
    const found: typeof errors = {};
    if (!reason.trim()) found.reason = { key: "validation.reasonRequired" };
    if (action === "reinstate" && (!validTo || (participant.reference_date && validTo <= participant.reference_date))) {
      found.valid_to = { key: "validation.newValidToAfterReference" };
    }
    if (found.reason || found.valid_to) {
      setErrors(found);
      return;
    }

    setSaving(true);
    const result = await callApi(`/api/participants/${participant.id}/status`, {
      method: "POST",
      body: {
        action,
        reason,
        valid_to: action === "reinstate" ? validTo : null,
        expected_updated_at: participant.updated_at,
      },
    });
    setSaving(false);
    if (!result.ok) {
      setErrors({ form: result });
      return;
    }
    toast.success(t("common.saved"));
    setReason("");
    setValidTo("");
    setErrors({});
    onDone();
  }

  return (
    <Dialog open={action !== null} onOpenChange={(open) => !open && close()}>
      <DialogContent>
        {action && (
          <form onSubmit={submit} noValidate className="flex flex-col gap-4">
            <DialogHeader>
              <DialogTitle>{t(`participants.actions.${action}`)}</DialogTitle>
              <DialogDescription>
                {participant.code} {participant.name}:{" "}
                {participant.effective_status ? t(`enums.participantStatus.${participant.effective_status}`) : "—"} →{" "}
                {t(`enums.participantStatus.${ACTION_TARGET[action]}`)}
              </DialogDescription>
            </DialogHeader>
            {action === "reinstate" && (
              <FormField id="status-valid-to" label={t("participants.newValidTo")} required error={errorText(errors.valid_to)}>
                {(control) => (
                  <Input {...control} type="date" value={validTo} onChange={(event) => setValidTo(event.target.value)} />
                )}
              </FormField>
            )}
            <FormField id="status-reason" label={t("participants.reason")} required error={errorText(errors.reason)}>
              {(control) => (
                <textarea
                  {...control}
                  className="min-h-20 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                />
              )}
            </FormField>
            {errors.form && (
              <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {errorText(errors.form)}
              </p>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" disabled={saving} onClick={close}>
                {t("common.cancel")}
              </Button>
              <Button type="submit" disabled={saving} aria-busy={saving}>
                {saving ? t("common.saving") : t("common.confirm")}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
