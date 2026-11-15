"use client";

import { useState } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { callApi, type ApiFailure } from "@/lib/api/call-api";
import { useErrorText, type ErrorRef } from "@/lib/api/use-error-text";
import { useT } from "@/lib/i18n/i18n-provider";
import type { ReconciliationBuilt, ReconciliationConfirmed, ReconciliationSheet } from "@/lib/reconciliation/reconciliation-record";
import { RECONCILIATION_NOTE_MAX } from "@/lib/validation/reconciliation-schemas";

const TEXTAREA_CLASS =
  "min-h-20 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 aria-invalid:border-destructive dark:bg-input/30";

/** Refusals that mean the screen shows an old state: announce, then reload (DEC-001 re-decides the buttons). */
const RELOAD_CODES = new Set(["DAY_LOCKED", "NOT_LATEST_VERSION", "INVALID_STATE", "RECONCILIATION_STALE"]);

type Props = {
  date: string;
  sheet: ReconciliationSheet | null;
  stale: boolean;
  /** The view is reloading after a write: act only on the fresh version (else a fast click confirms an old id). */
  reloading: boolean;
  onChanged: () => void;
};

/**
 * SCR-daily-reconciliation-sheet R4 (E14-E16), rendered only when canWrite (ROLE-005, day 未締め):
 *   no sheet               -> Build only;
 *   latest not confirmed   -> Rebuild + 備考 + 確認 (確認 hidden while stale);
 *   latest confirmed       -> Rebuild only (a new version starts unconfirmed).
 * The client checks the 備考 rule before sending; confirm_reconciliation decides again.
 */
export function ReconciliationActions({ date, sheet, stale, reloading, onChanged }: Props) {
  const t = useT();
  const errorText = useErrorText();
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<ErrorRef | null>(null);
  const [formError, setFormError] = useState<ErrorRef | null>(null);
  const [busy, setBusy] = useState<"build" | "confirm" | null>(null);
  const confirmable = sheet !== null && sheet.checkedBy === null;

  async function build() {
    setBusy("build");
    setFormError(null);
    const result = await callApi<ReconciliationBuilt>("/api/reconciliations", { method: "POST", body: { date } });
    setBusy(null);
    if (!result.ok) return refused(result, "build");
    toast.success(t("reconciliation.built", { n: result.data.version }));
    setNote("");
    setNoteError(null);
    onChanged();
  }

  async function confirm() {
    if (!sheet) return;
    if (sheet.diffCount > 0 && note.trim() === "") {
      setNoteError({ key: "reconciliation.errors.noteRequired" });
      document.getElementById("reconciliation-note")?.focus();
      return;
    }
    setBusy("confirm");
    setFormError(null);
    const result = await callApi<ReconciliationConfirmed>(`/api/reconciliations/${sheet.id}/confirm`, { method: "POST", body: { note } });
    setBusy(null);
    if (!result.ok) return refused(result, "confirm");
    toast.success(t("reconciliation.confirmed"));
    onChanged();
  }

  function refused(result: ApiFailure, action: "build" | "confirm") {
    if (RELOAD_CODES.has(result.code)) {
      toast.error(errorText(result));
      onChanged();
    } else if (action === "confirm" && (result.code === "NOTE_REQUIRED" || result.code === "VALIDATION_FAILED")) {
      setNoteError(result);
    } else {
      setFormError(result);
    }
  }

  const disabled = busy !== null || reloading;
  return (
    <div className="flex flex-col gap-3">
      {formError && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errorText(formError)}
        </p>
      )}
      {confirmable && !stale && (
        <FormField
          id="reconciliation-note"
          label={t("reconciliation.note")}
          required={sheet.diffCount > 0}
          hint={t("reconciliation.noteHint", { max: RECONCILIATION_NOTE_MAX })}
          error={errorText(noteError)}
        >
          {(control) => (
            <textarea
              {...control}
              className={TEXTAREA_CLASS}
              maxLength={RECONCILIATION_NOTE_MAX}
              value={note}
              disabled={disabled}
              onChange={(event) => {
                setNote(event.target.value);
                setNoteError(null);
              }}
            />
          )}
        </FormField>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant={sheet ? "outline" : "default"} className="h-10" disabled={disabled} aria-busy={busy === "build"} onClick={() => void build()}>
          {busy === "build" ? t("reconciliation.building") : sheet ? t("reconciliation.rebuild") : t("reconciliation.build")}
        </Button>
        {confirmable && !stale && (
          <Button className="h-10" disabled={disabled} aria-busy={busy === "confirm"} onClick={() => void confirm()}>
            {busy === "confirm" ? t("reconciliation.confirming") : t("reconciliation.confirm")}
          </Button>
        )}
      </div>
    </div>
  );
}
