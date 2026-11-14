import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

/**
 * Shown by a page when the signed-in user's roles do not include it (US002, "forbidden" state).
 * Display only: the page's APIs refuse the same users with 403 on their own.
 */
export function AccessDenied() {
  return (
    <div role="alert" className="flex flex-col items-start gap-3 rounded-xl p-4 ring-1 ring-foreground/10">
      <p className="text-sm">Bạn không có quyền dùng chức năng này</p>
      <Link href="/" className={buttonVariants({ variant: "outline", size: "sm" })}>
        Về trang chủ
      </Link>
    </div>
  );
}
