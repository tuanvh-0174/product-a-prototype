import type { Metadata } from "next";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { LoginForm } from "@/components/login-form";
import { MockBadge } from "@/components/mock-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getT, pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("auth.pageTitle");

/** SCR-Login (/login). Signed-in users never see it: proxy.ts redirects them to /. */
export default async function LoginPage() {
  const t = await getT();
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-3 bg-muted/40 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1 className="text-lg">
              {t("common.appName")} — {t("auth.pageTitle")}
            </h1>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <LoginForm />
          {/* E05 · FR-203 / BR-005 */}
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <MockBadge />
            <span>{t("auth.mfaNote")}</span>
          </p>
        </CardContent>
      </Card>
      <LocaleSwitcher />
    </main>
  );
}
