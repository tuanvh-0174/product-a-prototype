"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n/i18n-provider";

type QueryStatusProps = {
  loading: boolean;
  error: string | null;
  isEmpty: boolean;
  emptyText: string;
  onRetry?: () => void;
  /** Shown next to the empty text (e.g. "Clear filters"). */
  emptyAction?: ReactNode;
};

/**
 * Loading / error / empty block for a list (UI states of the list screens).
 * Renders nothing once there is data to show. Errors never show partial data.
 */
export function QueryStatus({ loading, error, isEmpty, emptyText, onRetry, emptyAction }: QueryStatusProps) {
  const t = useT();
  if (loading) {
    return (
      <div aria-busy="true" aria-live="polite" className="flex flex-col gap-2 py-2">
        <span className="sr-only">{t("common.loading")}</span>
        {[0, 1, 2].map((row) => (
          <div key={row} className="h-8 animate-pulse rounded-md bg-muted" />
        ))}
      </div>
    );
  }
  if (error) {
    return (
      <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
        <span>{error}</span>
        {onRetry && (
          <Button variant="outline" size="sm" onClick={onRetry}>
            {t("common.retry")}
          </Button>
        )}
      </div>
    );
  }
  if (isEmpty) {
    return (
      <div role="status" className="flex flex-wrap items-center gap-3 py-6 text-sm text-muted-foreground">
        <span>{emptyText}</span>
        {emptyAction}
      </div>
    );
  }
  return null;
}
