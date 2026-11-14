/**
 * The menu entry a pathname belongs to: the longest href that equals the pathname or is a
 * path-segment prefix of it (`/participants/expiring` beats `/participants`; `/participants/3`
 * marks `/participants`). `/` matches only itself. Pure: serves the sidebar `aria-current`
 * and the breadcrumb.
 */
export function activeMenuHref<H extends string>(pathname: string, hrefs: readonly H[]): H | null {
  let best: H | null = null;
  for (const href of hrefs) {
    const matches = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
    if (matches && (best === null || href.length > best.length)) best = href;
  }
  return best;
}
