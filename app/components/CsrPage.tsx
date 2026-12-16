import Link from "next/link";

import CsrForms from "@/components/CsrForms";
import SupportEmail from "@/components/SupportEmail";
import { GlowOrb, Reveal, RevealItem, RevealStagger } from "@/components/motion";
import {
  CSR_AIMS,
  CSR_CONTACT,
  CSR_FELLOW_PATH,
  CSR_FOCUS_AREAS,
  CSR_HERO,
  CSR_PAID_SERVICES,
  CSR_PROCESS,
} from "@/lib/csr-data";

function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <Reveal className="mx-auto mb-12 max-w-3xl text-center">
      <span className="mb-4 inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-xs font-medium uppercase tracking-widest text-teal-300">
        {eyebrow}
      </span>
      <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      {description && <p className="mt-4 text-base leading-relaxed text-mist">{description}</p>}
    </Reveal>
  );
}

export function CsrPage() {
  return (
    <div className="relative min-h-screen bg-ink font-sans text-[#0F172A] dark:text-white">
      <section className="relative overflow-hidden px-6 pt-40 pb-20">
        <GlowOrb className="-left-24 top-10 h-80 w-80 bg-gradient-to-br from-teal-500 to-emerald-500 opacity-25 blur-3xl" />
        <GlowOrb className="-right-24 bottom-10 h-80 w-80 bg-gradient-to-br from-amber-500 to-orange-500 opacity-15 blur-3xl" />

        <div className="relative mx-auto max-w-4xl text-center">
          <Reveal>
            <span className="mb-6 inline-flex items-center gap-2 rounded-full bg-teal-500/10 px-4 py-1.5 text-xs font-medium uppercase tracking-widest text-teal-300 ring-1 ring-teal-400/20">
              🤝 {CSR_HERO.eyebrow}
            </span>
          </Reveal>
          <Reveal delay={0.1}>
            <h1 className="font-display text-4xl font-bold leading-[1.1] tracking-tight sm:text-6xl">
              {CSR_HERO.title} <span className="text-gradient">{CSR_HERO.highlight}</span>
            </h1>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-mist sm:text-lg">
              {CSR_HERO.description}
            </p>
          </Reveal>
          <Reveal delay={0.3}>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <a
                href="#enquiry"
                className="rounded-2xl bg-gradient-to-r from-teal-500 to-emerald-500 px-7 py-3.5 text-sm font-semibold text-white shadow-glow transition-transform hover:scale-105"
              >
                Partner with us →
              </a>
              <a
                href="#focus"
                className="rounded-2xl glass border border-slate-300/80 dark:border-white/15 px-7 py-3.5 text-sm font-semibold text-[#0F172A] dark:text-white shadow-sm transition-colors hover:bg-slate-100 dark:hover:bg-white/10"
              >
                Explore focus areas
              </a>
            </div>
          </Reveal>

          <Reveal delay={0.4} className="mt-14 w-full">
            <div className="mx-auto grid max-w-4xl grid-cols-2 gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-4">
              {CSR_HERO.metrics.map((metric) => (
                <div key={metric.label} className="flex flex-col items-center gap-1 bg-ink-soft p-5">
                  <span className="font-display text-xl font-bold text-gradient sm:text-2xl">{metric.value}</span>
                  <span className="text-center text-xs text-fog">{metric.label}</span>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section id="aims" className="relative px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <SectionHeading
            eyebrow="Why the CSR wing exists"
            title="Two aims, one practical approach"
            description="We do not stop at writing proposals. We stay involved in execution — from the first NGO conversation to content, technology and impact reporting."
          />
          <RevealStagger className="grid gap-6 md:grid-cols-2">
            {CSR_AIMS.map((aim, index) => (
              <RevealItem key={aim.title}>
                <div className="h-full rounded-3xl glass p-7">
                  <span className="font-mono text-xs font-bold text-teal-300">0{index + 1}</span>
                  <h3 className="mt-3 font-display text-xl font-semibold">{aim.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-mist">{aim.summary}</p>
                </div>
              </RevealItem>
            ))}
          </RevealStagger>
        </div>
      </section>

      <section id="focus" className="relative px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="Focus areas"
            title="Where we want to make a difference"
            description="Starting themes for NGO partnerships and CSR projects. Each project is chosen with partners based on real need, feasibility and measurable outcomes."
          />
          <RevealStagger className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CSR_FOCUS_AREAS.map((area) => (
              <RevealItem key={area.title}>
                <div className="h-full rounded-3xl glass p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/5 text-xl">
                    {area.icon}
                  </span>
                  <h3 className="mt-4 font-display text-lg font-semibold">{area.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-mist">{area.summary}</p>
                </div>
              </RevealItem>
            ))}
          </RevealStagger>
        </div>
      </section>

      <section id="process" className="relative px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="How we work"
            title="Marketing starts first. Content and tech join when a project is proven."
            description="A simple sequence keeps effort focused on real partnerships instead of proposals that never leave the page."
          />
          <RevealStagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CSR_PROCESS.map((step) => (
              <RevealItem key={step.step}>
                <div className="h-full rounded-3xl glass p-6">
                  <span className="font-display text-2xl font-bold text-teal-400/60">{step.step}</span>
                  <h3 className="mt-3 font-display text-base font-semibold">{step.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-mist">{step.summary}</p>
                </div>
              </RevealItem>
            ))}
          </RevealStagger>
        </div>
      </section>

      <section id="services" className="relative px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="Paid services for NGOs"
            title="Help existing work grow"
            description="For NGOs that already have a mission and work on the ground, we offer practical services on a paid basis so the support is sustainable and accountable."
          />
          <RevealStagger className="grid gap-5 sm:grid-cols-2">
            {CSR_PAID_SERVICES.map((service) => (
              <RevealItem key={service.title}>
                <div className="h-full rounded-3xl glass p-6">
                  <h3 className="font-display text-lg font-semibold">{service.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-mist">{service.summary}</p>
                </div>
              </RevealItem>
            ))}
          </RevealStagger>
        </div>
      </section>

      <section id="fellows" className="relative px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="Fellowship & alumni"
            title="Real work for fellows. A lasting path for alumni."
            description="As projects come online, fellows and alumni can work with NGOs and initiatives through Kavi Solutions — with the role and paid/voluntary nature always clear."
          />
          <RevealStagger className="grid gap-5 md:grid-cols-3">
            {CSR_FELLOW_PATH.map((item) => (
              <RevealItem key={item.title}>
                <div className="h-full rounded-3xl glass p-6">
                  <h3 className="font-display text-lg font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-mist">{item.summary}</p>
                </div>
              </RevealItem>
            ))}
          </RevealStagger>
        </div>
      </section>

      <section id="enquiry" className="relative px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="Enquiry"
            title="Work with the CSR wing"
            description="Whether you run an NGO, want to fund a project, or want to contribute as a fellow or alumnus, tell us about the issue and the change you want to see."
          />
          <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
            <div className="space-y-4">
              <div className="rounded-3xl glass p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-300">Contact</p>
                <p className="mt-3 text-sm text-mist">
                  Email: <SupportEmail href className="font-semibold text-teal-300 hover:underline" />
                </p>
                <p className="mt-2 text-xs text-fog">{CSR_CONTACT.location}</p>
                <p className="mt-4 text-xs leading-relaxed text-fog">
                  Unconfirmed organisations are treated as exploratory connections, never as clients or
                  partners. No partnership is claimed until it is agreed in writing.
                </p>
              </div>
              <div className="rounded-3xl glass p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-300">
                  Already interested in Kavi Fellowship?
                </p>
                <p className="mt-3 text-sm leading-relaxed text-mist">
                  Fellows can work on CSR projects during the fellowship, and interested alumni can continue
                  after it ends.
                </p>
                <Link
                  href="/fellowship"
                  className="mt-4 inline-flex text-sm font-semibold text-teal-300 hover:underline"
                >
                  Explore Kavi Fellowship →
                </Link>
              </div>
            </div>
            <CsrForms />
          </div>
        </div>
      </section>
    </div>
  );
}
