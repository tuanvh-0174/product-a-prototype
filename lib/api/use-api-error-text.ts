"use client";

import { useCallback } from "react";
import { useT } from "@/lib/i18n/i18n-provider";

/**
 * Text for a failed `callApi` result. The server already sent a message in the request's
 * locale; client-side failures (no response, unreadable body) have an empty message and
 * get theirs from the catalog here.
 */
export function useApiErrorText() {
  const t = useT();
  return useCallback(
    (error: { code: string; message: string }) =>
      error.message || t(error.code === "NETWORK_ERROR" ? "apiErrors.NETWORK_ERROR" : "apiErrors.UNKNOWN"),
    [t],
  );
}
