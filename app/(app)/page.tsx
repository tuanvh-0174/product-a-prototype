import type { Metadata } from "next";
import Link from "next/link";
import { loadMeStateSafe } from "@/lib/auth/load-me";
import { getT, pageMetadata } from "@/lib/i18n/server";

export const generateMetadata = (): Promise<Metadata> => pageMetadata("nav.home");

/**
 * SCR-Home (/): menu cards = union of the readable screens of every 付与 role (DEC-001,
 * ROLE_MENU). Display layer only — each screen and API checks roles again. Links to
 * screens of later phases (lots, trades, ...) open once those phases ship.
 */
export default async function HomePage() {
  // Anonymous, no-role and failed lookups are rendered by the layout instead of this page.
  const state = await loadMeStateSafe();
  if (state.status !== "ok") return null;

  const t = await getT();
  const { menu } = state.me;
  return (
    <section aria-labelledby="home-title" className="flex flex-col gap-4">
      <h1 id="home-title" className="text-lg font-semibold">
        {t("nav.homeTitle")}
      </h1>
      {menu.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("nav.homeEmpty")}</p>
      ) : (
        <nav aria-label={t("nav.menuAria")}>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {menu.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  prefetch={false}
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
