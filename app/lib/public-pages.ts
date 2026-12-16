/* Public service pages that can be published or hidden from the admin panel.
   Keep the keys in sync with api/src/modules/pages/pages.service.ts and the
   page_*_enabled rows in app_settings. */

export const PUBLIC_PAGES = [
  {
    key: "web",
    label: "Web Systems",
    href: "/web",
    blurb: "Websites, web apps and distributed systems.",
  },
  {
    key: "mobile",
    label: "Mobile Platforms",
    href: "/mobile",
    blurb: "Native iOS and Android apps with offline-first sync.",
  },
  {
    key: "product",
    label: "Product Design",
    href: "/product",
    blurb: "Product strategy, UX/UI design and MVP sprints.",
  },
  {
    key: "marketing",
    label: "Growth Systems",
    href: "/marketing",
    blurb: "SEO, paid growth, content and attribution pipelines.",
  },
  {
    key: "aiBlockchain",
    label: "Applied AI & Deep Tech",
    href: "/ai-blockchain",
    blurb: "Agentic AI, RAG, smart contracts and applied research.",
  },
  {
    key: "government",
    label: "Government Technology",
    href: "/government",
    blurb: "Modernisation, security and digital service delivery for public platforms.",
  },
  {
    key: "survey",
    label: "Survey & Research",
    href: "/survey",
    blurb: "Field surveys, market research and data collection.",
  },
  {
    key: "financial",
    label: "Financial Services",
    href: "/financial",
    blurb: "Tax filing, planning, accounting and cash flow support.",
  },
  {
    key: "farms",
    label: "Kavi Farms",
    href: "/farms",
    blurb: "Farm products, village experiences and weekend tourism packages.",
  },
  {
    key: "gurukulam",
    label: "Kavi Gurukulam",
    href: "/gurukulam",
    blurb: "Long-term learn, build and earn pathway.",
  },
  {
    key: "institute",
    label: "Kavi Institute",
    href: "/institute",
    blurb: "Education, career guidance and employment support for students.",
  },
  {
    key: "csr",
    label: "CSR Wing",
    href: "/csr",
    blurb: "NGO partnerships, CSR projects, fellows and paid services for NGOs.",
  },
] as const;

export type GatedPage = (typeof PUBLIC_PAGES)[number]["key"];
export type PageVisibility = Record<GatedPage, boolean>;

export const GATED_PAGES = PUBLIC_PAGES.map((page) => page.key);

/* Anything other than an explicit true stays hidden. This is shared by the
   server-side route gates and the client-side navigation filters. */
export const normalizePageVisibility = (value: unknown): PageVisibility => {
  const record =
    value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};

  return Object.fromEntries(
    GATED_PAGES.map((key) => [key, record[key] === true]),
  ) as PageVisibility;
};
