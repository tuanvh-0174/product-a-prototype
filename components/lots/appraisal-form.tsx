"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { AppraisalExtraFields } from "@/components/lots/appraisal-extra-fields";
import { AppraisalLotSummary } from "@/components/lots/appraisal-lot-summary";
import { RadioChoiceGroup } from "@/components/lots/radio-choice-group";
import { QueryStatus } from "@/components/query-status";
import { Button, buttonVariants } from "@/components/ui/button";
import { callApi } from "@/lib/api/call-api";
import { useApiQuery } from "@/lib/api/use-api-query";
import { useErrorText, type ErrorRef } from "@/lib/api/use-error-text";
import { useT } from "@/lib/i18n/i18n-provider";
import { issueMessage } from "@/lib/i18n/zod-issue-message";
import type { AppraisalCreated, LotDetail, LotMasters, RecordCandidate } from "@/lib/lots/lot-record";
import { appraisalSchema } from "@/lib/validation/lot-schemas";

/** SCR-lot-appraisal (ROLE-002): the lot (GET /api/lots/{id}) and the 記録候補 (GET /api/lot-masters). */
export function AppraisalForm({ id }: { id: string }) {
  const lotQuery = useApiQuery<LotDetail>(`/api/lots/${id}`);
  const masters = useApiQuery<LotMasters>("/api/lot-masters");
  if (!lotQuery.data || !masters.data) {
    const failed = lotQuery.error ? lotQuery : masters.error ? masters : null;
    return (
      <QueryStatus
        loading={!failed}
        error={failed?.error ?? null}
        isEmpty={false}
        emptyText=""
        onRetry={failed && failed.errorStatus !== 404 ? failed.reload : undefined}
      />
    );
  }
  return (
    <AppraisalEditor lot={lotQuery.data} candidates={masters.data.record_candidates} reloading={lotQuery.loading} onReload={lotQuery.reload} />
  );
}

type EditorProps = { lot: LotDetail; candidates: RecordCandidate[]; reloading: boolean; onReload: () => void };
type Errors = { result_code?: ErrorRef; note?: ErrorRef };

/**
 * E03-E08 → POST /api/lots/{id}/appraisals (A5). No result is preselected (FR-231); the newest
 * appraisal id shown on screen goes along as based_on (BR-008). 409 STALE_LOT / LOT_FINALIZED:
 * the message stays on top and the lot is reloaded, so E02 shows the current result (and based_on
 * moves to it) or Save turns off for a 確定 lot. Success: toast, back to the lot detail.
 */
function AppraisalEditor({ lot, candidates, reloading, onReload }: EditorProps) {
  const t = useT();
  const errorText = useErrorText();
  const router = useRouter();
  const [result, setResult] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<ErrorRef | null>(null);
  const [saving, setSaving] = useState(false);

  const finalized = lot.status === "確定";
  const basedOn = lot.appraisals[0]?.id ?? null;
  const disabled = saving || reloading || finalized;

  function validate(next: { result_code: string; note: string }): Errors {
    const parsed = appraisalSchema.safeParse({ ...next, based_on_appraisal_id: basedOn });
    const found: Errors = {};
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === "result_code" || field === "note") found[field] ??= issueMessage(issue);
      }
    }
    return found;
  }

  function changeNote(value: string) {
    setNote(value);
    setErrors((current) => ({ ...current, note: validate({ result_code: result, note: value }).note }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validate({ result_code: result, note });
    if (found.result_code || found.note) {
      setErrors(found);
      document.getElementById(found.result_code ? "appraisal-result-0" : "appraisal-note")?.focus();
      return;
    }

    setSaving(true);
    setFormError(null);
    const response = await callApi<AppraisalCreated>(`/api/lots/${lot.id}/appraisals`, {
      method: "POST",
      body: { result_code: result, note, based_on_appraisal_id: basedOn },
    });
    setSaving(false);
    if (response.ok) {
      toast.success(t("lots.appraisalSaved"));
      router.push(`/lots/${lot.id}`);
      return;
    }
    setFormError(response);
    if (response.code === "STALE_LOT" || response.code === "LOT_FINALIZED") onReload();
  }

  return (
    <form onSubmit={submit} noValidate className="flex max-w-2xl flex-col gap-4">
      {finalized && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {t("apiErrors.LOT_FINALIZED")}
        </p>
      )}
      {formError && !(finalized && "code" in formError && formError.code === "LOT_FINALIZED") && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errorText(formError)}
        </p>
      )}
      <AppraisalLotSummary lot={lot} />

      {candidates.length === 0 ? (
        <p role="status" className="text-sm text-muted-foreground">
          {t("lots.noCandidates")}
        </p>
      ) : (
        <RadioChoiceGroup
          name="appraisal-result"
          legend={t("lots.resultLegend")}
          required
          options={candidates.map((candidate) => ({ value: candidate.code, label: candidate.label }))}
          value={result}
          disabled={disabled}
          error={errorText(errors.result_code)}
          onChange={(value) => {
            setResult(value);
            setErrors((current) => ({ ...current, result_code: undefined }));
          }}
        />
      )}
      <AppraisalExtraFields note={note} noteError={errorText(errors.note)} disabled={disabled} onNoteChange={changeNote} />

      <div className="sticky bottom-0 flex gap-2 bg-background py-3">
        <Button type="submit" disabled={disabled || candidates.length === 0} aria-busy={saving}>
          {saving ? t("common.saving") : t("common.save")}
        </Button>
        <Link href={`/lots/${lot.id}`} className={buttonVariants({ variant: "outline" })}>
          {t("common.cancel")}
        </Link>
      </div>
    </form>
  );
}
