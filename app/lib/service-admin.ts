import {
  BrainCircuit,
  Globe,
  Landmark,
  Layers3,
  Megaphone,
  PenTool,
  Smartphone,
  Sprout,
  type LucideIcon,
} from "lucide-react";

import type { LeadService } from "@/lib/leads";
import type { GatedPage } from "@/lib/public-pages";

export type ServiceAdminConfig = {
  key: string;
  navKey: string;
  pageKey: GatedPage;
  label: string;
  href: string;
  liveHref: string;
  description: string;
  icon: LucideIcon;
  leadService?: LeadService;
};

export const SERVICE_ADMIN_PAGES: ServiceAdminConfig[] = [
  {
    key: "web",
    navKey: "service-web",
    pageKey: "web",
    label: "Web Development",
    href: "/admin/web",
    liveHref: "/web",
    description: "Websites, web applications and distributed web systems.",
    icon: Globe,
  },
  {
    key: "mobile",
    navKey: "service-mobile",
    pageKey: "mobile",
    label: "Mobile Development",
    href: "/admin/mobile",
    liveHref: "/mobile",
    description: "Native iOS, Android and offline-first mobile platforms.",
    icon: Smartphone,
  },
  {
    key: "product",
    navKey: "service-product",
    pageKey: "product",
    label: "Product Design",
    href: "/admin/product",
    liveHref: "/product",
    description: "Product strategy, UX/UI systems and MVP delivery.",
    icon: PenTool,
  },
  {
    key: "marketing",
    navKey: "service-marketing",
    pageKey: "marketing",
    label: "Digital Marketing",
    href: "/admin/marketing",
    liveHref: "/marketing",
    description: "SEO, paid growth, content and attribution systems.",
    icon: Megaphone,
  },
  {
    key: "ai-blockchain",
    navKey: "service-ai",
    pageKey: "aiBlockchain",
    label: "AI & Blockchain",
    href: "/admin/ai-blockchain",
    liveHref: "/ai-blockchain",
    description: "Applied AI, agentic workflows and blockchain systems.",
    icon: BrainCircuit,
  },
  {
    key: "financial",
    navKey: "service-financial",
    pageKey: "financial",
    label: "Financial Services",
    href: "/admin/financial",
    liveHref: "/financial",
    description: "Tax, accounting, compliance and cash-flow support.",
    icon: Layers3,
    leadService: "financial",
  },
  {
    key: "government",
    navKey: "service-government",
    pageKey: "government",
    label: "Government Technology",
    href: "/admin/government",
    liveHref: "/government",
    description: "Citizen portals, public workflows and government modernisation.",
    icon: Landmark,
    leadService: "government",
  },
  {
    key: "farms",
    navKey: "service-farms",
    pageKey: "farms",
    label: "Kavi Farms",
    href: "/admin/farms",
    liveHref: "/farms",
    description: "Farm products, village experiences and tourism packages.",
    icon: Sprout,
    leadService: "farms",
  },
];

export const serviceAdmin = (key: string): ServiceAdminConfig => {
  const service = SERVICE_ADMIN_PAGES.find((item) => item.key === key);
  if (!service) throw new Error(`Unknown service admin page: ${key}`);
  return service;
};
