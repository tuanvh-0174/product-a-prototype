import type { Metadata } from "next";
import Link from "next/link";
import { loadMeStateSafe } from "@/lib/auth/load-me";

export const metadata: Metadata = { title: "Trang chủ — Product A" };

/**
 * SCR-Home (/): menu cards = union of the readable screens of every 付与 role (DEC-001,
 * ROLE_MENU). Display layer only — each screen and API checks roles again. Links to
 * screens of later phases (lots, trades, ...) open once those phases ship.
 */
export default async function HomePage() {
  // Anonymous, no-role and failed lookups are rendered by the layout instead of this page.
  const state = await loadMeStateSafe();
  if (state.status !== "ok") return null;

  const { menu } = state.me;
  return (
    <section aria-labelledby="home-title" className="flex flex-col gap-4">
      <h1 id="home-title" className="text-lg font-semibold">
        Chức năng của bạn
      </h1>
      {menu.length === 0 ? (
        <p className="text-sm text-muted-foreground">Chưa có chức năng nào cho vai trò của bạn</p>
      ) : (
        <nav aria-label="Menu theo vai trò">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {menu.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="flex h-full flex-col gap-1 rounded-xl p-4 ring-1 ring-foreground/10 transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <span className="font-medium">{item.label}</span>
                  <span className="text-xs text-muted-foreground">{item.href}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </section>
  );
}
