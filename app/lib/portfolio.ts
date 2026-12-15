/* Service keys used to scope projects and certificates to the admin screen
   they belong to. Keep in sync with api/src/_shared/portfolio.ts. */
export const PORTFOLIO_SERVICES = [
  "web",
  "mobile",
  "product",
  "marketing",
  "ai-blockchain",
  "financial",
  "government",
  "farms",
  "survey",
  "fellowship",
  "gurukulam",
] as const;

export type PortfolioService = (typeof PORTFOLIO_SERVICES)[number];

export const PORTFOLIO_SERVICE_LABELS: Record<PortfolioService, string> = {
  web: "Web Development",
  mobile: "Mobile Development",
  product: "Product Design",
  marketing: "Digital Marketing",
  "ai-blockchain": "AI & Blockchain",
  financial: "Financial Services",
  government: "Government Technology",
  farms: "Kavi Farms",
  survey: "Survey & Research",
  fellowship: "Fellowship",
  gurukulam: "Gurukulam",
};

export const isPortfolioService = (value: unknown): value is PortfolioService =>
  typeof value === "string" && (PORTFOLIO_SERVICES as readonly string[]).includes(value);

export const portfolioServiceLabel = (value: string | null | undefined): string =>
  isPortfolioService(value) ? PORTFOLIO_SERVICE_LABELS[value] : "General";
