/* Portfolio items (projects and certificates) are scoped to the service page
   they belong to. Keep this list in sync with app/lib/portfolio.ts. */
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

export const isPortfolioService = (value: unknown): value is PortfolioService =>
  typeof value === "string" && (PORTFOLIO_SERVICES as readonly string[]).includes(value);

export const portfolioServiceOrNull = (value: unknown): PortfolioService | null => {
  const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";
  return isPortfolioService(normalized) ? normalized : null;
};
