"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { callApi } from "@/lib/api/call-api";
import { useErrorText, type ErrorRef } from "@/lib/api/use-error-text";
import { useT } from "@/lib/i18n/i18n-provider";
import type { BusinessDayLocked } from "@/lib/reconciliation/reconciliation-record";

type Props = { date: string | null; onClose: () => void; onChanged: () => void };

/**
 * SCR-business-day-lock R3 (E07-E09): "Lock {date}? It cannot be undone." Cancel has the initial
 * focus. Lock -> POST /api/business-days/{date}/lock with `{}`. Success, DAY_LOCKED (someone else
 * locked it) and LOCK_CONDITIONS_NOT_MET (blockers changed) close the dialog, announce and reload;
 * any other refusal stays in the dialog.
 */
export function LockDayDialog({ date, onClose, onChanged }: Props) {
  const t = useT();
  const errorText = useErrorText();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorRef | null>(null);

  function close() {
    setError(null);
    onClose();
  }

  async function lock() {
    if (!date) return;
    setBusy(true);
    setError(null);
    const result = await callApi<BusinessDayLocked>(`/api/business-days/${date}/lock`, { method: "POST", body: {} });
    setBusy(false);
    if (result.ok) {
      toast.success(t("reconciliation.days.lockedToast", { date }));
    } else if (result.code === "DAY_LOCKED") {
      toast.error(t("reconciliation.days.alreadyLocked"));
    } else if (result.code === "LOCK_CONDITIONS_NOT_MET") {
      toast.error(errorText(result));
    } else {
      setError(result);
      return;
    }
    close();
    onChanged();
  }

  return (
    <Dialog open={date !== null} onOpenChange={(open) => !open && !busy && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("reconciliation.days.lockTitle", { date: date ?? "" })}</DialogTitle>
          <DialogDescription>{t("reconciliation.days.lockText")}</DialogDescription>
        </DialogHeader>
        {error && (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {errorText(error)}
          </p>
        )}
        <DialogFooter>
          <Button type="button" variant="outline" autoFocus disabled={busy} onClick={close}>
            {t("common.cancel")}
          </Button>
          <Button type="button" variant="destructive" disabled={busy} aria-busy={busy} onClick={() => void lock()}>
            {busy ? t("reconciliation.days.locking") : t("reconciliation.days.lockAgree")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
