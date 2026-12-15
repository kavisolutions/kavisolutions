import Link from "next/link";
import { ArrowRight, FileText } from "lucide-react";

import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import SupportEmail from "@/components/SupportEmail";

export type LegalSection = {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
};

type LegalPageProps = {
  eyebrow: string;
  title: string;
  description: string;
  lastUpdated: string;
  sections: LegalSection[];
  contactBlurb: string;
};

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export default function LegalPage({
  eyebrow,
  title,
  description,
  lastUpdated,
  sections,
  contactBlurb,
}: LegalPageProps) {
  return (
    <div className="min-h-screen bg-ink text-slate-900 dark:text-[#F7F9FC] flex flex-col">
      <Navbar />

      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-slate-200 px-6 pt-36 pb-14 dark:border-[rgba(148,163,184,0.12)]">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute -top-28 left-1/2 h-64 w-[40rem] -translate-x-1/2 rounded-full bg-blue-500/10 blur-3xl dark:bg-[#175CD3]/20" />
            <div className="absolute -right-24 top-10 h-48 w-48 rounded-full bg-cyan-400/10 blur-3xl dark:bg-[#06B6D4]/10" />
          </div>

          <div className="relative mx-auto max-w-[880px]">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/70 px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-600 dark:border-[rgba(148,163,184,0.18)] dark:bg-[rgba(18,29,47,0.7)] dark:text-[#91B4FF]">
              <FileText className="h-3 w-3" />
              {eyebrow}
            </span>

            <h1 className="mt-5 font-display text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
              {title}
            </h1>

            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-[#A5B3C7] sm:text-[15px]">
              {description}
            </p>

            <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-[#7889A0]">
              Last updated · {lastUpdated}
            </p>
          </div>
        </section>

        <div className="mx-auto w-full max-w-[880px] px-6 py-12 sm:py-16">
          <div className="space-y-6">
            {sections.map((section, index) => (
              <section
                key={section.title}
                id={slugify(section.title)}
                className="scroll-mt-28 rounded-2xl border border-slate-200 bg-white/80 p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-8 dark:border-[rgba(148,163,184,0.14)] dark:bg-[rgba(18,29,47,0.7)] dark:shadow-none"
              >
                <h2 className="flex items-baseline gap-3 font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-[#F7F9FC] sm:text-xl">
                  <span className="font-mono text-xs font-semibold text-blue-600 dark:text-[#91B4FF]">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  {section.title}
                </h2>

                <div className="mt-4 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-[#A5B3C7] sm:text-[15px]">
                  {section.paragraphs?.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}

                  {section.bullets && (
                    <ul className="space-y-2.5">
                      {section.bullets.map((bullet) => (
                        <li key={bullet} className="flex gap-3">
                          <span
                            aria-hidden
                            className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500 dark:bg-[#91B4FF]"
                          />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            ))}
          </div>

          <section className="mt-6 overflow-hidden rounded-2xl border border-blue-200 bg-blue-50/80 p-6 sm:p-8 dark:border-[#175CD3]/30 dark:bg-[#175CD3]/10">
            <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-[#F7F9FC] sm:text-xl">
              Questions or requests
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-[#A5B3C7] sm:text-[15px]">
              {contactBlurb}
            </p>
            <p className="mt-4 text-sm text-slate-600 dark:text-[#A5B3C7]">
              Email{" "}
              <SupportEmail
                href
                className="font-medium text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-800 dark:text-[#91B4FF] dark:decoration-[#91B4FF]/40 dark:hover:text-white"
              />{" "}
              · Kavi Solutions, Bengaluru, Karnataka, India.
            </p>
            <Link
              href="/#contact"
              className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-[12px] bg-[#175CD3] px-6 text-[14px] font-medium text-white transition-all hover:bg-[#1849A9] shadow-[0_0_20px_rgba(23,92,211,0.3)]"
            >
              Start a conversation
              <ArrowRight className="h-4 w-4" />
            </Link>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
