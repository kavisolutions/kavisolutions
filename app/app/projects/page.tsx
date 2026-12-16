"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ExternalLink,
  Terminal,
  Activity,
  Cpu,
  MapPin,
  ShieldCheck,
  Lock,
} from "lucide-react";
import type { Project } from "@/lib/team";
import { PORTFOLIO_SERVICES, portfolioServiceLabel, type PortfolioService } from "@/lib/portfolio";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Reveal, RevealItem, RevealStagger, TiltCard } from "@/components/motion";

type DisplayProject = Project & {
  metrics?: string;
  badge?: string;
  icon?: string;
};

const SERVICE_PORTFOLIO_PROJECTS: DisplayProject[] = [
  {
    id: "kavi-survey-research-platform",
    service: "survey",
    name: "Kavi Survey & Research Solutions",
    description:
      "Dedicated field-research vertical with its own frontend and API process: service verticals, project formats, previous survey work, surveyor network registration, coverage locations and a private lead inbox. Includes previous survey work references (IFMR, World Bank, Metro Card, Tata Sky, Smoking study, ITC, Piramal Group).",
    appLink: "",
    webLink: "https://kavisolutions.in/survey",
    liveLinkType: "web",
    sortOrder: 10,
    projectTypes: ["Web", "Survey"],
    skills: ["Next.js", "NestJS", "PostgreSQL", "Field research", "Surveyor registry", "Lead inbox"],
    metrics: "Live · Research vertical",
    badge: "Field Research",
    icon: "activity",
  },
  {
    id: "kavi-career-portal",
    service: "web",
    name: "Kavi Career — Recruitment OS",
    description:
      "AI-powered recruitment platform with candidate, admin, interviewer and HR portals: job applications, AI question generation, proctored online exams, scorecards, rankings and offer letters.",
    appLink: "",
    webLink: "https://kavisolutions.in/career",
    liveLinkType: "web",
    sortOrder: 11,
    projectTypes: ["Web", "AI"],
    skills: ["Next.js", "NestJS", "PostgreSQL", "Drizzle", "AI generation", "Proctoring"],
    metrics: "Live · 4 portals",
    badge: "Recruitment OS",
    icon: "cpu",
  },
  {
    id: "kavi-financial-services",
    service: "financial",
    name: "Kavi Financial Services",
    description:
      "Financial services vertical covering individual and business tax filing, planning, accounting, GST and cash-flow support, with a dedicated enquiry flow feeding the unified lead inbox.",
    appLink: "",
    webLink: "https://kavisolutions.in/financial",
    liveLinkType: "web",
    sortOrder: 12,
    projectTypes: ["Web", "Advisory"],
    skills: ["Next.js", "NestJS", "Lead capture", "Email notifications"],
    metrics: "Live · Service vertical",
    badge: "Financial Services",
    icon: "shield-check",
  },
  {
    id: "kavi-government-technology",
    service: "government",
    name: "Government Technology Services",
    description:
      "Public-platform modernisation practice: citizen journey mapping, portal assessment, security and compliance review, and modern frontend/backend delivery for government and education platforms.",
    appLink: "",
    webLink: "https://kavisolutions.in/government",
    liveLinkType: "web",
    sortOrder: 13,
    projectTypes: ["Web", "GovTech"],
    skills: ["Journey mapping", "Security review", "Next.js", "NestJS", "Accessibility"],
    metrics: "Live · Service vertical",
    badge: "GovTech",
    icon: "lock",
  },
  {
    id: "kavi-farms-platform",
    service: "farms",
    name: "Kavi Farms — Produce & Village Tourism",
    description:
      "Farm products and village tourism vertical with product and tourism enquiry flows, seller details and lead capture managed from the unified admin inbox.",
    appLink: "",
    webLink: "https://kavisolutions.in/farms",
    liveLinkType: "web",
    sortOrder: 14,
    projectTypes: ["Web", "Commerce"],
    skills: ["Next.js", "NestJS", "Lead capture", "Enquiry workflows"],
    metrics: "Live · Service vertical",
    badge: "Farm & Tourism",
    icon: "map-pin",
  },
  {
    id: "survey-ifmr",
    service: "survey",
    name: "IFMR — survey assignment",
    description:
      "Previous survey work reference: research-institution survey assignment. Listed as past work supplied by Kavi Solutions, not a current client endorsement.",
    appLink: "",
    webLink: "",
    liveLinkType: "web",
    sortOrder: 20,
    projectTypes: ["Survey"],
    skills: ["Field surveys", "Data collection"],
    metrics: "Past survey work",
    badge: "Survey & Research",
    icon: "activity",
  },
  {
    id: "survey-world-bank",
    service: "survey",
    name: "World Bank — socio-economic survey support",
    description:
      "Previous survey work reference: socio-economic survey support. Listed as past work supplied by Kavi Solutions, not a current client endorsement.",
    appLink: "",
    webLink: "",
    liveLinkType: "web",
    sortOrder: 21,
    projectTypes: ["Survey"],
    skills: ["Household surveys", "Socio-economic research"],
    metrics: "Past survey work",
    badge: "Survey & Research",
    icon: "activity",
  },
  {
    id: "survey-metro-card",
    service: "survey",
    name: "Metro Card — commuter study",
    description:
      "Previous survey work reference: commuter and public-transport study. Listed as past work supplied by Kavi Solutions, not a current client endorsement.",
    appLink: "",
    webLink: "",
    liveLinkType: "web",
    sortOrder: 22,
    projectTypes: ["Survey"],
    skills: ["Transit research", "Consumer feedback"],
    metrics: "Past survey work",
    badge: "Survey & Research",
    icon: "activity",
  },
  {
    id: "survey-tata-sky",
    service: "survey",
    name: "Tata Sky — consumer & product feedback",
    description:
      "Previous survey work reference: consumer and product feedback study. Listed as past work supplied by Kavi Solutions, not a current client endorsement.",
    appLink: "",
    webLink: "",
    liveLinkType: "web",
    sortOrder: 23,
    projectTypes: ["Survey"],
    skills: ["Consumer research", "Product feedback"],
    metrics: "Past survey work",
    badge: "Survey & Research",
    icon: "activity",
  },
  {
    id: "survey-smoking-study",
    service: "survey",
    name: "Smoking study — public health survey",
    description:
      "Previous survey work reference: public-health and behaviour survey. Listed as past work supplied by Kavi Solutions, not a current client endorsement.",
    appLink: "",
    webLink: "",
    liveLinkType: "web",
    sortOrder: 24,
    projectTypes: ["Survey"],
    skills: ["Public health", "Behaviour research"],
    metrics: "Past survey work",
    badge: "Survey & Research",
    icon: "activity",
  },
  {
    id: "survey-itc",
    service: "survey",
    name: "ITC — consumer & market research",
    description:
      "Previous survey work reference: consumer and market research. Listed as past work supplied by Kavi Solutions, not a current client endorsement.",
    appLink: "",
    webLink: "",
    liveLinkType: "web",
    sortOrder: 25,
    projectTypes: ["Survey"],
    skills: ["Market research", "Consumer research"],
    metrics: "Past survey work",
    badge: "Survey & Research",
    icon: "activity",
  },
  {
    id: "survey-piramal",
    service: "survey",
    name: "Piramal Group — healthcare & market research",
    description:
      "Previous survey work reference: healthcare and market research. Listed as past work supplied by Kavi Solutions, not a current client endorsement.",
    appLink: "",
    webLink: "",
    liveLinkType: "web",
    sortOrder: 26,
    projectTypes: ["Survey"],
    skills: ["Healthcare research", "Market research"],
    metrics: "Past survey work",
    badge: "Survey & Research",
    icon: "activity",
  },
];

const PORTFOLIO_PROJECTS: DisplayProject[] = [
  {
    id: "kavi-tent-on-rent",
    service: "web",
    name: "Tent on Rent",
    description:
      "Multi-vendor tent and event-equipment rental marketplace with date-based inventory, verified owners, advance payments, order lifecycle and an Expo app on top of a NestJS API.",
    appLink: "",
    webLink: "https://tentonrent.kavisolutions.in",
    liveLinkType: "web",
    sortOrder: 1,
    projectTypes: ["App", "Web"],
    skills: [
      "Expo",
      "React Native",
      "Next.js",
      "NestJS",
      "PostgreSQL",
      "Redis",
      "MinIO",
      "Razorpay",
    ],
    metrics: "Live · App + Web",
    badge: "Marketplace",
    icon: "map-pin",
  },
  {
    id: "kavi-where-am-i",
    service: "ai-blockchain",
    name: "Where Am I",
    description:
      "AI visual inventory that turns cupboard photos into searchable objects, then shows exactly where each item is stored. Live at whereami.kavisolutions.in.",
    appLink: "",
    webLink: "https://whereami.kavisolutions.in",
    liveLinkType: "web",
    sortOrder: 2,
    projectTypes: ["Web", "App"],
    skills: [
      "Next.js",
      "Expo",
      "better-auth",
      "Drizzle ORM",
      "PostgreSQL",
      "pgvector",
      "MinIO",
      "Groq",
    ],
    metrics: "Live · AI Search",
    badge: "Computer Vision",
    icon: "activity",
  },
  {
    id: "kavi-social-agent",
    service: "marketing",
    name: "Social Agent",
    description:
      "Scheduled social publishing sidecar that imports a year of images, writes captions with a vision model, routes every post through Telegram approval and publishes to LinkedIn, Facebook and Instagram.",
    appLink: "",
    webLink: "",
    liveLinkType: "web",
    sortOrder: 3,
    projectTypes: ["Web"],
    skills: [
      "Fastify",
      "TypeScript",
      "SQLite",
      "Node cron",
      "LinkedIn API",
      "Meta Graph API",
      "Telegram Bot API",
    ],
    metrics: "Automation · Internal",
    badge: "AI Captions",
    icon: "cpu",
  },
  {
    id: "kavi-certificate-system",
    service: "web",
    name: "Certificate System",
    description:
      "Print-ready certificate design system with five templates, QR verification, batch CSV issuing and an audit registry wired to the public /verify page.",
    appLink: "",
    webLink: "https://kavisolutions.in/verify",
    liveLinkType: "web",
    sortOrder: 4,
    projectTypes: ["Web"],
    skills: [
      "HTML/CSS",
      "JavaScript",
      "qrcode",
      "jsQR",
      "PDF generation",
      "QR verification",
    ],
    metrics: "Live · Verification",
    badge: "Print Ready",
    icon: "shield-check",
  },
  {
    id: "kavi-solutions-platform",
    service: "web",
    name: "Kavi Solutions Platform",
    description:
      "This site: a Next.js 16 marketing platform with a NestJS API, Better Auth sign-in, admin-managed team, projects, certificates and surveyors, live page switches and MinIO uploads.",
    appLink: "",
    webLink: "https://kavisolutions.in",
    liveLinkType: "web",
    sortOrder: 5,
    projectTypes: ["Web", "Enterprise"],
    skills: [
      "Next.js",
      "React 19",
      "TypeScript",
      "Tailwind CSS",
      "NestJS",
      "PostgreSQL",
      "Drizzle ORM",
      "Better Auth",
      "Docker",
    ],
    metrics: "Live · Platform",
    badge: "Production",
    icon: "terminal",
  },
];

function ProjectIcon({ icon }: { icon?: string }) {
  switch (icon) {
    case "terminal":
      return <Terminal className="h-5 w-5" />;
    case "activity":
      return <Activity className="h-5 w-5" />;
    case "cpu":
      return <Cpu className="h-5 w-5" />;
    case "map-pin":
      return <MapPin className="h-5 w-5" />;
    case "shield-check":
      return <ShieldCheck className="h-5 w-5" />;
    case "lock":
      return <Lock className="h-5 w-5" />;
    default:
      return <Terminal className="h-5 w-5" />;
  }
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<DisplayProject[]>([
    ...PORTFOLIO_PROJECTS,
    ...SERVICE_PORTFOLIO_PROJECTS,
  ]);
  const [filter, setFilter] = useState<"all" | "App" | "Web">("all");
  const [serviceFilter, setServiceFilter] = useState<"all" | PortfolioService>("all");

  useEffect(() => {
    fetch("/api/projects")
      .then((res) => res.json())
      .then((data: { projects?: Project[]; error?: string }) => {
        if (!data.error && Array.isArray(data.projects) && data.projects.length > 0) {
          const apiProjects = data.projects.map((project) => ({
            ...project,
            service: project.service || "web",
          }));
          const apiIds = new Set(apiProjects.map((project) => project.id));
          // Keep admin-managed projects as the source of truth and keep the
          // built-in service showcase (including survey past work) available.
          setProjects([
            ...apiProjects,
            ...PORTFOLIO_PROJECTS.filter((project) => !apiIds.has(project.id)),
            ...SERVICE_PORTFOLIO_PROJECTS.filter((project) => !apiIds.has(project.id)),
          ]);
        }
      })
      .catch(() => {
        // Keep the built-in portfolio while the API is unavailable.
      });
  }, []);

  const availableServices = useMemo(() => {
    const present = new Set(
      projects
        .map((project) => project.service)
        .filter((service): service is PortfolioService =>
          Boolean(service) && (PORTFOLIO_SERVICES as readonly string[]).includes(service as string),
        ),
    );
    return PORTFOLIO_SERVICES.filter((service) => present.has(service));
  }, [projects]);

  const visible = projects.filter((p) => {
    if (filter !== "all" && !p.projectTypes?.includes(filter)) return false;
    if (serviceFilter !== "all" && p.service !== serviceFilter) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-ink font-sans text-[#F7F9FC]">
      <Navbar />

      <main className="px-6 pt-36 pb-20">
        <div className="mx-auto max-w-[1152px]">
          <Reveal className="mb-12 text-center">
            <div className="inline-flex items-center gap-2 mb-3">
              <span className="h-2 w-2 rounded-full bg-[#175CD3]" />
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-[#91B4FF]">
                SHIPPED PRODUCTION WORK
              </span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-[#F7F9FC]">
              Our <span className="bg-gradient-to-r from-[#91B4FF] to-[#68FCBF] bg-clip-text text-transparent">Projects</span>
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-base text-[#A5B3C7]">
              Products, service platforms and field projects we&apos;ve designed, built and shipped — from web and mobile apps to research, advisory and public-service work.
            </p>
          </Reveal>

          {/* Delivery type Filter Pills */}
          <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
            {(["all", "Web", "App"] as const).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-full px-5 py-2 text-xs font-mono font-medium transition-all ${
                  filter === key
                    ? "bg-[#175CD3] text-white shadow-[0_0_20px_rgba(23,92,211,0.4)]"
                    : "bg-[#19202E] text-[#7889A0] hover:text-[#F7F9FC] border border-[rgba(148,163,184,0.14)]"
                }`}
              >
                {key === "all" ? "All Systems" : `${key} Applications`}
              </button>
            ))}
          </div>

          {/* Service Filter Pills */}
          <div className="mb-10 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setServiceFilter("all")}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                serviceFilter === "all"
                  ? "bg-[#175CD3]/20 text-[#91B4FF] border border-[#91B4FF]/40"
                  : "bg-[#19202E]/60 text-[#7889A0] hover:text-[#F7F9FC] border border-[rgba(148,163,184,0.12)]"
              }`}
            >
              All services
            </button>
            {availableServices.map((service) => (
              <button
                key={service}
                type="button"
                onClick={() => setServiceFilter(service)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all ${
                  serviceFilter === service
                    ? "bg-[#175CD3]/20 text-[#91B4FF] border border-[#91B4FF]/40"
                    : "bg-[#19202E]/60 text-[#7889A0] hover:text-[#F7F9FC] border border-[rgba(148,163,184,0.12)]"
                }`}
              >
                {portfolioServiceLabel(service)}
              </button>
            ))}
          </div>

          {/* Projects Grid with 3D Tilt */}
          <RevealStagger className="grid gap-6 sm:grid-cols-2">
            {visible.map((project) => (
              <RevealItem key={project.id}>
                <TiltCard
                  intensity={8}
                  className="group relative flex h-full flex-col justify-between overflow-hidden rounded-[24px] bg-[rgba(18,29,47,0.85)] backdrop-blur-[16px] border border-[rgba(148,163,184,0.16)] p-7 sm:p-8 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.5)] hover:border-[rgba(148,163,184,0.35)] transition-all"
                >
                  <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#2563EB] to-[#06B6D4]" />

                  <div>
                    <div className="mb-5 flex items-start justify-between gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#19202E] border border-[rgba(148,163,184,0.14)] text-[#91B4FF] group-hover:bg-[#175CD3] group-hover:text-white transition-colors">
                        <ProjectIcon icon={project.icon} />
                      </div>
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {project.metrics && (
                          <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 text-[11px] font-mono text-emerald-400">
                            {project.metrics}
                          </span>
                        )}
                        {project.service && (
                          <span className="rounded-full bg-[#175CD3]/15 border border-[#91B4FF]/25 px-3 py-1 text-[11px] font-mono text-[#91B4FF]">
                            {portfolioServiceLabel(project.service)}
                          </span>
                        )}
                        {project.projectTypes.map((type) => (
                          <span
                            key={type}
                            className="rounded-full bg-[#151B2A] border border-[rgba(148,163,184,0.14)] px-3 py-1 text-[11px] font-mono text-[#91B4FF]"
                          >
                            {type}
                          </span>
                        ))}
                      </div>
                    </div>

                    <h3 className="font-display text-2xl font-semibold text-[#F7F9FC] mb-2 leading-snug">
                      {project.name}
                    </h3>
                    {project.description && (
                      <p className="text-[14px] leading-relaxed text-[#A5B3C7] mb-5">
                        {project.description}
                      </p>
                    )}

                    {project.skills && project.skills.length > 0 && (
                      <div className="mb-6 flex flex-wrap gap-1.5">
                        {project.skills.map((skill) => (
                          <span
                            key={skill}
                            className="rounded-md border border-[rgba(148,163,184,0.12)] bg-[#19202E]/60 px-2.5 py-1 text-[11px] font-mono text-[#7889A0]"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between border-t border-[rgba(148,163,184,0.12)] pt-4 text-xs font-mono text-[#7889A0]">
                    <span className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                      {project.badge || "Production Live"}
                    </span>
                    {project.webLink || project.appLink ? (
                      <a
                        href={project.webLink || project.appLink}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#91B4FF] group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1"
                      >
                        Visit live <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-[#91B4FF] inline-flex items-center gap-1">
                        Case Spec <ArrowRight className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                </TiltCard>
              </RevealItem>
            ))}
          </RevealStagger>

          {visible.length === 0 && (
            <p className="rounded-2xl border border-[rgba(148,163,184,0.16)] bg-[rgba(18,29,47,0.65)] p-8 text-center text-sm text-[#A5B3C7]">
              No projects match those filters yet.
            </p>
          )}

          {/* CTA Section from Stitch P03 */}
          <Reveal className="mt-20">
            <div className="relative overflow-hidden rounded-[28px] border border-[rgba(148,163,184,0.18)] bg-[rgba(18,29,47,0.85)] backdrop-blur-[20px] p-10 sm:p-14 text-center shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)]">
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#2563EB] via-[#91B4FF] to-[#06B6D4]" />
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#F7F9FC] mb-4">
                Want an engineered system like these?
              </h2>
              <p className="mx-auto max-w-xl text-base text-[#A5B3C7] mb-8 leading-relaxed">
                From high-concurrency web backends to distributed mobile platforms, we architect and deploy production systems that scale.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <Link
                  href="/#contact"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-[12px] bg-[#175CD3] hover:bg-[#1849A9] text-white px-8 text-[15px] font-medium transition-all shadow-[0_0_24px_rgba(23,92,211,0.4)]"
                >
                  <span>Let&apos;s Talk</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </main>

      <Footer />
    </div>
  );
}
