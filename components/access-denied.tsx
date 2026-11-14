import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { getT } from "@/lib/i18n/server";

/**
 * Shown by a page when the signed-in user's roles do not include it (US002, "forbidden" state).
 * Display only: the page's APIs refuse the same users with 403 on their own.
 */
export async function AccessDenied() {
  const t = await getT();
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-xl p-4 ring-1 ring-foreground/10">
      <p className="text-sm">{t("apiErrors.FORBIDDEN")}</p>
      <Link href="/" className={buttonVariants({ variant: "outline", size: "sm" })}>
        {t("common.backHome")}
      </Link>
    </div>
  );
}
