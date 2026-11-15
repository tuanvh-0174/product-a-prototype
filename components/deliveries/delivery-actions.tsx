"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/form-field";
import { formatQtyWithUnit } from "@/components/lots/lot-format";
import { parseQty } from "@/components/lots/lot-intake-values";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { callApi } from "@/lib/api/call-api";
import { useErrorText, type ErrorRef } from "@/lib/api/use-error-text";
import type { DeliveryDetail, DeliveryWriteResult } from "@/lib/deliveries/delivery-record";
import { useLocale, useT } from "@/lib/i18n/i18n-provider";
import { decodeMessage } from "@/lib/i18n/zod-issue-message";
import { deliveryPieceMessage } from "@/lib/validation/delivery-schemas";

type Action = "start" | "records" | "complete";

const DONE_KEY = { start: "deliveries.started", records: "deliveries.pieceSaved", complete: "deliveries.completed" } as const;
/** Refusals that mean the screen shows old figures: announce, then reload (the area may disappear). */
const STALE_KEY: Partial<Record<string, "deliveries.changedByOther" | "deliveries.dayLocked">> = {
  INVALID_STATE: "deliveries.changedByOther",
  DAY_LOCKED: "deliveries.dayLocked",
};

type Props = { detail: DeliveryDetail; onChanged: () => void };

/**
 * SCR-delivery-detail R3 (DEC-001, rendered only when can_write): 引渡し開始 while 待機中 (A3),
 * the piece form (A4) and "confirm completion" with a dialog naming the remaining quantity (A5).
 * Every success reloads the detail from the server (no client-side arithmetic, §4 note).
 */
export function DeliveryActions({ detail, onChanged }: Props) {
  const t = useT();
  const locale = useLocale();
  const errorText = useErrorText();
  const [qty, setQty] = useState("");
  const [qtyError, setQtyError] = useState<ErrorRef | null>(null);
  const [formError, setFormError] = useState<ErrorRef | null>(null);
  const [busy, setBusy] = useState<Action | null>(null);
  const [confirming, setConfirming] = useState(false);
  const remainingText = formatQtyWithUnit(t, locale, detail.remaining_qty, detail.unit_decimals, detail.unit);

  async function run(action: Action, body?: unknown) {
    setBusy(action);
    setFormError(null);
    const result = await callApi<DeliveryWriteResult>(`/api/deliveries/${detail.id}/${action}`, { method: "POST", body });
    setBusy(null);
    setConfirming(false);
    if (result.ok) {
      toast.success(t(DONE_KEY[action]));
      setQty("");
      setQtyError(null);
      onChanged();
      return;
    }
    const staleKey = STALE_KEY[result.code];
    if (staleKey) {
      toast.error(t(staleKey));
      onChanged();
    } else if (result.code === "OVER_REMAINING" || result.code === "INVALID_QTY") {
      setQtyError(result);
      document.getElementById("delivery-qty")?.focus();
      onChanged();
    } else {
      setFormError(result);
    }
  }

  function submitPiece(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = parseQty(qty);
    const message = deliveryPieceMessage(value, detail.unit_decimals, detail.remaining_qty, remainingText);
    if (message) {
      setQtyError(decodeMessage(message));
      document.getElementById("delivery-qty")?.focus();
      return;
    }
    void run("records", { qty: value });
  }

  const disabled = busy !== null;
  return (
    <div className="flex flex-col gap-4">
      {formError && (
        <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {errorText(formError)}
        </p>
      )}
      {detail.status === "待機中" && (
        <Button className="h-11 w-fit" disabled={disabled} aria-busy={busy === "start"} onClick={() => void run("start")}>
          {busy === "start" ? t("deliveries.working") : t("deliveries.start")}
        </Button>
      )}

      <form onSubmit={submitPiece} noValidate className="flex flex-wrap items-start gap-2">
        <FormField id="delivery-qty" label={t("deliveries.pieceQty")} required hint={qtyError ? undefined : t("deliveries.pieceHint", { qty: remainingText })} error={errorText(qtyError)}>
          {(control) => (
            <Input
              {...control}
              className="h-11 w-40"
              type="number"
              inputMode={detail.unit_decimals === 0 ? "numeric" : "decimal"}
              step={10 ** -detail.unit_decimals}
              min={0}
              disabled={disabled}
              value={qty}
              onChange={(event) => {
                setQty(event.target.value);
                setQtyError(null);
              }}
            />
          )}
        </FormField>
        <Button type="submit" variant="outline" className="mt-5 h-11" disabled={disabled} aria-busy={busy === "records"}>
          {busy === "records" ? t("deliveries.working") : t("deliveries.savePiece")}
        </Button>
      </form>

      <Button className="h-11 w-fit" disabled={disabled} onClick={() => setConfirming(true)}>
        {t("deliveries.complete")}
      </Button>
      <Dialog open={confirming} onOpenChange={(open) => !open && !disabled && setConfirming(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("deliveries.completeTitle")}</DialogTitle>
            <DialogDescription>
              {t("deliveries.completeText", { qty: remainingText, status: t("enums.deliveryStatus.完了") })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={disabled} onClick={() => setConfirming(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="button" disabled={disabled} aria-busy={busy === "complete"} onClick={() => void run("complete")}>
              {busy === "complete" ? t("deliveries.working") : t("deliveries.agree")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
