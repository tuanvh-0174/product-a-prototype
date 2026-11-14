"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

/**
 * Light/dark theme (class strategy). next-themes keeps the choice in localStorage and injects a
 * blocking script, so the first paint already has the right class. Light by default: the OS
 * setting is not followed, only the toggle.
 */
export function ThemeProvider(props: ComponentProps<typeof NextThemesProvider>) {
  return <NextThemesProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange {...props} />;
}
