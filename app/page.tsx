import { Suspense } from "react";
import { LogoutButton } from "@/components/logout-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { createSupabaseServerClient } from "@/lib/supabase/server-client";

/** Home placeholder: shows who is signed in and offers logout. The role menu replaces it later. */
export default function HomePage() {
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>
            <h1 className="text-lg">Product A</h1>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-start gap-4">
          <Suspense fallback={<p className="text-sm text-muted-foreground">Đang tải…</p>}>
            <SignedInUser />
          </Suspense>
          <LogoutButton />
        </CardContent>
      </Card>
    </main>
  );
}

async function SignedInUser() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  return (
    <p className="text-sm">
      Đang đăng nhập: <span className="font-medium">{data.user?.email ?? "—"}</span>
    </p>
  );
}
