"use client";

import { MockBadge } from "@/components/mock-badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/lib/i18n/i18n-provider";
import { NOTE_MAX } from "@/lib/validation/lot-schemas";

const TEXTAREA_CLASS =
  "min-h-24 w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 aria-invalid:border-destructive dark:bg-input/30";

/** The counter is announced only once the note gets close to the limit (SCR-lot-appraisal §9). */
const COUNTER_ANNOUNCE_FROM = NOTE_MAX - 50;

type Props = { note: string; noteError?: string; disabled: boolean; onNoteChange: (value: string) => void };

/**
 * SCR-lot-appraisal E04-E06: the optional note with a character counter (BR-006: <= 500,
 * checked on change), and the photo input, which is a Mock (FR-234): the chosen file is never
 * read, sent or saved — the input is uncontrolled and the form only posts result and note.
 */
export function AppraisalExtraFields({ note, noteError, disabled, onNoteChange }: Props) {
  const t = useT();
  const describedBy = ["appraisal-note-counter", noteError ? "appraisal-note-error" : null].filter(Boolean).join(" ");

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="appraisal-note">{t("lots.note")}</Label>
        <textarea
          id="appraisal-note"
          name="appraisal-note"
          className={TEXTAREA_CLASS}
          value={note}
          disabled={disabled}
          aria-invalid={noteError ? true : undefined}
          aria-describedby={describedBy}
          onChange={(event) => onNoteChange(event.target.value)}
        />
        <p
          id="appraisal-note-counter"
          aria-live={note.length >= COUNTER_ANNOUNCE_FROM ? "polite" : "off"}
          className="text-xs text-muted-foreground tabular-nums"
        >
          {t("lots.noteCounter", { count: note.length, max: NOTE_MAX })}
        </p>
        {noteError && (
          <p id="appraisal-note-error" className="text-sm text-destructive">
            {noteError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <Label htmlFor="appraisal-photo">{t("lots.photo")}</Label>
          <MockBadge />
        </div>
        <Input
          id="appraisal-photo"
          type="file"
          accept="image/*"
          className="h-10 max-w-sm"
          disabled={disabled}
          aria-describedby="appraisal-photo-hint"
        />
        <p id="appraisal-photo-hint" className="text-xs text-muted-foreground">
          {t("lots.photoHint")}
        </p>
      </div>
    </>
  );
}
