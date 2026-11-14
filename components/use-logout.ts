"use client";

import { useState } from "react";
import { toast } from "sonner";
import { readApiErrorMessage } from "@/lib/api/read-api-error-message";
import { useT } from "@/lib/i18n/i18n-provider";

/**
 * A2 logout, shared by the avatar menu and the no-role screen: ends the session, then a full
 * navigation to /login drops all client state.
 */
export function useLogout() {
  const t = useT();
  const [pending, setPending] = useState(false);

  async function logout() {
    setPending(true);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      // 401: the session had already ended; the user is effectively signed out.
      if (response.ok || response.status === 401) {
        window.location.replace("/login");
        return;
      }
      const body: unknown = await response.json().catch(() => null);
      toast.error(readApiErrorMessage(body) ?? t("auth.logoutRetry"));
    } catch {
      toast.error(t("auth.logoutRetry"));
    }
    setPending(false);
  }

  return { pending, logout };
}
