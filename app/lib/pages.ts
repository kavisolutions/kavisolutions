import { cache } from "react";

import {
  normalizePageVisibility,
  type GatedPage,
  type PageVisibility,
} from "./public-pages";

/* Server-only helper for the public page switches.
 *
 * The switches live in the admin panel (`app_settings`), not in environment
 * variables, because publishing a page should not need a rebuild. The check
 * therefore runs per request: set `dynamic = "force-dynamic"` on any route
 * that calls this, otherwise Next.js would bake the answer into a static page
 * at build time and a toggle would appear to do nothing. */

export type { GatedPage, PageVisibility };

export const apiBaseUrl = (): string =>
  (
    process.env.BACKEND_URL ??
    (process.env.NODE_ENV === "development" ? "http://localhost:2601" : "")
  ).replace(/\/+$/, "");

/* Kept as a local alias so the existing page-visibility code reads naturally. */
const backendUrl = apiBaseUrl;

/* Wrapped in React's cache so a route that calls this from both
   `generateMetadata` and the page component fetches it once per request. */
export const pageVisibility = cache(async (): Promise<PageVisibility> => {
  const base = backendUrl();
  if (!base) return normalizePageVisibility(null);

  try {
    const res = await fetch(`${base}/api/pages`, { cache: "no-store" });
    if (!res.ok) return normalizePageVisibility(null);

    const data = (await res.json().catch(() => null)) as {
      pages?: unknown;
    } | null;
    return normalizePageVisibility(data?.pages);
  } catch {
    /* Fail closed: an unreachable API must hide the page rather than publish
       work nobody approved. */
    return normalizePageVisibility(null);
  }
});

export const isPageEnabled = async (page: GatedPage): Promise<boolean> => {
  const visibility = await pageVisibility();
  return visibility[page];
};
