"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { readApiErrorMessage } from "@/lib/api/read-api-error-message";

const RETRY_MESSAGE = "Không đăng xuất được, hãy thử lại";

/** A2 logout: ends the session, then a full navigation to /login drops all client state. */
export function LogoutButton() {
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
      toast.error(readApiErrorMessage(body) ?? RETRY_MESSAGE);
    } catch {
      toast.error(RETRY_MESSAGE);
    }
    setPending(false);
  }

  return (
    <Button variant="outline" onClick={logout} disabled={pending} aria-busy={pending}>
      {pending ? "Đang đăng xuất…" : "Đăng xuất"}
    </Button>
  );
}
