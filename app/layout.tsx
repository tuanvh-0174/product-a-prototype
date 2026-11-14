import type { Metadata } from "next";
import { Geist_Mono, Inter, Noto_Sans_JP } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/sonner";
import { I18nProvider } from "@/lib/i18n/i18n-provider";
import { MESSAGES } from "@/lib/i18n/messages";
import { getLocale, getT } from "@/lib/i18n/server";
import "./globals.css";

// Inter ships a Vietnamese subset, so diacritics render in the same face.
// Noto Sans JP is served as unicode-range chunks (preload: false), so en/vi pages download none of it.
// The stack is `--font-sans` in globals.css: Inter, then Noto Sans JP, then the system fallback.
const sans = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
});

const japanese = Noto_Sans_JP({
  variable: "--font-jp",
  preload: false,
});

const mono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

/** Pages set only their own title; the template appends the app name. */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  const appName = t("common.appName");
  return {
    title: { default: appName, template: `%s — ${appName}` },
    description: t("common.appDescription"),
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    // suppressHydrationWarning: next-themes sets the theme class on <html> before React hydrates.
    <html lang={locale} suppressHydrationWarning className={`${sans.variable} ${japanese.variable} ${mono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <ThemeProvider>
          {/* Only the active locale's catalog is serialized to the browser. */}
          <I18nProvider locale={locale} messages={MESSAGES[locale]}>
            {children}
            <Toaster />
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
