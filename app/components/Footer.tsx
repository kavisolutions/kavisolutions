"use client";

import Link from "next/link";
import Image from "next/image";

import { SocialLinks } from "@/components/SocialLinks";
import { usePageVisibility } from "@/lib/use-page-visibility";
import type { GatedPage } from "@/lib/public-pages";

const footerServices: { href: string; label: string; page?: GatedPage }[] = [
  { href: "/web", label: "Web Development", page: "web" },
  { href: "/mobile", label: "Mobile Products", page: "mobile" },
  { href: "/product", label: "Product Design", page: "product" },
  { href: "/marketing", label: "Growth & SEO", page: "marketing" },
  { href: "/ai-blockchain", label: "AI & Blockchain", page: "aiBlockchain" },
  { href: "/survey", label: "Survey & Research", page: "survey" },
  { href: "/institute", label: "Kavi Institute", page: "institute" },
  { href: "/csr", label: "CSR Wing", page: "csr" },
  { href: "/career", label: "Careers" },
];

export default function Footer() {
  const pageVisibility = usePageVisibility();
  const visibleFooterServices = footerServices.filter(
    (service) => !service.page || pageVisibility?.[service.page] !== false,
  );

  return (
    <footer className="w-full bg-slate-50 dark:bg-[#0B1220] border-t border-slate-200 dark:border-[rgba(255,255,255,0.08)] mt-24">
      <div className="max-w-[1152px] mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-y-12 md:gap-x-8 pb-14 border-b border-slate-200 dark:border-[rgba(255,255,255,0.08)]">
          {/* Brand Info */}
          <div className="md:col-span-5 flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <span className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg shadow-glow">
                <Image
                  src="/logo.svg"
                  alt="Kavi Solutions Logo"
                  width={32}
                  height={32}
                  className="h-full w-full object-contain"
                />
              </span>
              <span className="font-display text-lg font-semibold tracking-tight text-slate-900 dark:text-[#F7F9FC]">
                Kavi<span className="text-blue-600 dark:text-[#91B4FF]">Solutions</span>
              </span>
            </div>
            <p className="text-xs sm:text-[13px] text-slate-600 dark:text-[#7889A0] max-w-sm leading-relaxed">
              Web · Mobile · Product · Marketing · AI · Fellowship
            </p>
            <p className="text-xs text-slate-500 dark:text-[#7889A0]">
              Bangalore &amp; beyond · Worldwide remote delivery.
            </p>
            <SocialLinks className="pt-1" />
          </div>

          {/* Nav links columns */}
          <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-8">
            <div className="flex flex-col gap-3">
              <span className="font-mono text-[11px] font-semibold text-slate-900 dark:text-[#F7F9FC] uppercase tracking-[0.2em]">
                Services
              </span>
              <ul className="flex flex-col gap-2.5 text-[14px] text-slate-600 dark:text-[#A5B3C7]">
                {visibleFooterServices.map((service) => (
                  <li key={service.href}>
                    <Link href={service.href} className="hover:text-slate-950 dark:hover:text-white transition-colors">
                      {service.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-3">
              <span className="font-mono text-[11px] font-semibold text-slate-900 dark:text-[#F7F9FC] uppercase tracking-[0.2em]">
                Studio
              </span>
              <ul className="flex flex-col gap-2.5 text-[14px] text-slate-600 dark:text-[#A5B3C7]">
                <li>
                  <Link href="/projects" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Selected Work
                  </Link>
                </li>
                <li>
                  <Link href="/fellowship" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Fellowship
                  </Link>
                </li>
                {pageVisibility?.gurukulam !== false && (
                  <li>
                    <Link href="/gurukulam" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                      Gurukulam
                    </Link>
                  </li>
                )}
                <li>
                  <Link href="/fellowship/support" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Support the Fellowship
                  </Link>
                </li>
                <li>
                  <Link href="/team" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Our Team
                  </Link>
                </li>
                <li>
                  <Link href="/#contact" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Contact &amp; Quotes
                  </Link>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-3">
              <span className="font-mono text-[11px] font-semibold text-slate-900 dark:text-[#F7F9FC] uppercase tracking-[0.2em]">
                Portal &amp; Legal
              </span>
              <ul className="flex flex-col gap-2.5 text-[14px] text-slate-600 dark:text-[#A5B3C7]">
                <li>
                  <Link href="/login" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Account Login
                  </Link>
                </li>
                <li>
                  <Link href="/verify" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Verify Certificate
                  </Link>
                </li>
                <li>
                  <Link href="/admin" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Admin Portal
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-slate-950 dark:hover:text-white transition-colors">
                    Terms &amp; Conditions
                  </Link>
                </li>
                <li className="text-xs text-slate-500 dark:text-[#7889A0] pt-1">
                  Private &amp; Confidential
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-[#7889A0]">
          <p>© {new Date().getFullYear()} Kavi Solutions. Worldwide · Remote-first.</p>
          <p className="font-mono text-[11px]">Engineered to impress and built to perform.</p>
        </div>
      </div>
    </footer>
  );
}
