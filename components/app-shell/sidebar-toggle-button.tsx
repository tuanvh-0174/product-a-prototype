"use client";

import { PanelLeftIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { useT } from "@/lib/i18n/i18n-provider";

/** Opens/closes the sidebar (icon mode on desktop, the sheet on mobile). Ctrl/Cmd+B does the same. */
export function SidebarToggleButton() {
  const t = useT();
  const { toggleSidebar } = useSidebar();
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={toggleSidebar}
      aria-label={t("shell.toggleSidebar")}
    >
      <PanelLeftIcon aria-hidden />
    </Button>
  );
}
