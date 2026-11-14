import type { Metadata } from "next";
import { LoginForm } from "@/components/login-form";
import { MockBadge } from "@/components/mock-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Đăng nhập — Product A" };

/** SCR-Login (/login). Signed-in users never see it: proxy.ts redirects them to /. */
export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-muted/40 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            <h1 className="text-lg">Product A — Đăng nhập</h1>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <LoginForm />
          {/* E05 · FR-203 / BR-005 */}
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <MockBadge />
            <span>MFA và khoá sau 5 lần sai chưa bật trong bản demo</span>
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
