import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { I18nProvider } from "@/lib/i18n/i18n-provider";
import { MESSAGES } from "@/lib/i18n/messages";
import { getLocale, getT } from "@/lib/i18n/server";
import "./globals.css";

// Inter ships a Vietnamese subset, so diacritics render in the same face.
// Japanese goes through the system CJK fallback (no webfont, YAGNI).
const sans = Inter({
  variable: "--font-sans",
  subsets: ["latin", "vietnamese"],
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
    <html lang={locale} className={`${sans.variable} ${mono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {/* Only the active locale's catalog is serialized to the browser. */}
        <I18nProvider locale={locale} messages={MESSAGES[locale]}>
          {children}
          <Toaster />
        </I18nProvider>
      </body>
    </html>
  );
}
