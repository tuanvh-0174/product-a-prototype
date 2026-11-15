"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useT } from "@/lib/i18n/i18n-provider";
import { MOCK_CSV_COLUMNS, SAMPLE_ACCOUNTING_CSV_FILENAME } from "@/lib/mock/sample-mock-screen-data";

/**
 * SCR-mock-screens P5 (E50, E51): the column list and the download of the fixed sample CSV from
 * A6 (GET /api/mock/accounting-export). A failed download (network, 401 / 403) shows an error
 * instead of saving the error body as a file.
 */
export function AccountingExportDownload() {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function download() {
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch("/api/mock/accounting-export", { cache: "no-store" });
      if (!response.ok) throw new Error(String(response.status));
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = SAMPLE_ACCOUNTING_CSV_FILENAME;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardContent className="flex flex-col items-start gap-3">
        <p className="text-sm">{t("mock.export.intro")}</p>
        <code className="rounded-md bg-muted px-2 py-1 text-xs break-all">{MOCK_CSV_COLUMNS.join(",")}</code>
        <Button className="h-10" disabled={busy} aria-busy={busy} onClick={() => void download()}>
          {busy ? t("mock.export.downloading") : t("mock.export.download")}
        </Button>
        <p aria-live="polite" className="text-sm text-destructive">
          {failed ? t("mock.export.downloadError") : ""}
        </p>
      </CardContent>
    </Card>
  );
}
