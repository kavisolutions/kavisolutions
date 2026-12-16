import InstituteForms from "@/components/InstituteForms";
import SupportEmail from "@/components/SupportEmail";
import { GlowOrb, Reveal, RevealItem, RevealStagger } from "@/components/motion";
import {
  INSTITUTE_AUDIENCE,
  INSTITUTE_CONTACT,
  INSTITUTE_HERO,
  INSTITUTE_IMPACT,
  INSTITUTE_PLATFORM,
  INSTITUTE_SERVICES,
  INSTITUTE_SUBSCRIPTION,
  INSTITUTE_SUPPORT_APPROACH,
  INSTITUTE_VISION,
} from "@/lib/institute-data";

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
      <span className="mb-4 inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-xs font-medium uppercase tracking-widest text-indigo-300">
        {eyebrow}
      </span>
      <h2 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      {description && <p className="mt-4 text-base leading-relaxed text-mist">{description}</p>}
    </Reveal>
  );
}

export function InstitutePage() {
  return (
    <div className="relative min-h-screen bg-ink font-sans text-[#0F172A] dark:text-white">
      <section className="relative overflow-hidden px-6 pt-40 pb-20">
        <GlowOrb className="-left-24 top-10 h-80 w-80 bg-gradient-to-br from-indigo-500 to-violet-500 opacity-25 blur-3xl" />
        <GlowOrb className="-right-24 bottom-10 h-80 w-80 bg-gradient-to-br from-teal-500 to-emerald-500 opacity-15 blur-3xl" />

        <div className="relative mx-auto max-w-4xl text-center">
          <Reveal>
            <span className="mb-6 inline-flex items-center gap-2 rounded-full bg-indigo-500/10 px-4 py-1.5 text-xs font-medium uppercase tracking-widest text-indigo-300 ring-1 ring-indigo-400/20">
              🎓 {INSTITUTE_HERO.eyebrow}
            </span>
          </Reveal>
          <Reveal delay={0.1}>
            <h1 className="font-display text-4xl font-bold leading-[1.1] tracking-tight sm:text-6xl">
              {INSTITUTE_HERO.title} <span className="text-gradient">{INSTITUTE_HERO.highlight}</span>
            </h1>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-mist sm:text-lg">
              {INSTITUTE_HERO.description}
            </p>
          </Reveal>
          <Reveal delay={0.3}>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <a
                href="#enquiry"
                className="rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-500 px-7 py-3.5 text-sm font-semibold text-white shadow-glow transition-transform hover:scale-105"
              >
                Register your interest →
              </a>
              <a
                href="#services"
                className="rounded-2xl glass border border-slate-300/80 dark:border-white/15 px-7 py-3.5 text-sm font-semibold text-[#0F172A] dark:text-white shadow-sm transition-colors hover:bg-slate-100 dark:hover:bg-white/10"
              >
                Explore services
              </a>
            </div>
          </Reveal>

          <Reveal delay={0.4} className="mt-14 w-full">
            <div className="mx-auto grid max-w-4xl grid-cols-2 gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-4">
              {INSTITUTE_HERO.metrics.map((metric) => (
                <div key={metric.label} className="flex flex-col items-center gap-1 bg-ink-soft p-5">
                  <span className="font-display text-2xl font-bold text-gradient sm:text-3xl">{metric.value}</span>
                  <span className="text-center text-xs text-fog">{metric.label}</span>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section id="vision" className="relative px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <SectionHeading eyebrow="Vision & mission" title="An education-to-employment platform" />
          <Reveal>
            <div className="rounded-3xl glass p-8 sm:p-10">
              <p className="font-display text-xl font-semibold leading-relaxed sm:text-2xl">
                {INSTITUTE_VISION.lead}
              </p>
              <p className="mt-5 text-sm leading-relaxed text-mist sm:text-base">{INSTITUTE_VISION.body}</p>
              <p className="mt-6 rounded-2xl border border-indigo-400/20 bg-indigo-500/10 px-5 py-4 text-sm font-semibold text-indigo-200">
                {INSTITUTE_VISION.highlight}
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="audience" className="relative px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="Who we support"
            title="Students and job seekers at every stage"
            description="From school students to research scholars and working professionals seeking a change."
          />
          <RevealStagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {INSTITUTE_AUDIENCE.map((item) => (
              <RevealItem key={item.title}>
                <div className="h-full rounded-3xl glass p-6">
                  <h3 className="font-display text-lg font-semibold">{item.title}</h3>
                  <p className="mt-1 text-sm text-mist">{item.detail}</p>
                </div>
              </RevealItem>
            ))}
          </RevealStagger>
        </div>
      </section>

      <section id="services" className="relative px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="Core services"
            title="Guidance, planning, skills and employment support"
            description="Four connected service areas that help students understand their options and take practical steps towards their goals."
          />
          <RevealStagger className="grid gap-6 md:grid-cols-2">
            {INSTITUTE_SERVICES.map((service) => (
              <RevealItem key={service.title}>
                <div className="h-full rounded-3xl glass p-7">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/5 text-2xl">
                    {service.icon}
                  </span>
                  <h3 className="mt-4 font-display text-xl font-semibold">{service.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-mist">{service.summary}</p>
                  <ul className="mt-5 space-y-2 border-t border-white/10 pt-5">
                    {service.items.map((item) => (
                      <li key={item} className="flex gap-2 text-xs leading-relaxed text-mist">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-indigo-400/70" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </RevealItem>
            ))}
          </RevealStagger>
        </div>
      </section>

      <section id="subscription" className="relative px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <SectionHeading
            eyebrow="Annual subscription model"
            title="Voluntary, transparent and focused on support"
            description="Students can subscribe based on their academic year and the services they want. The proposed structure increases progressively through the academic journey."
          />
          <Reveal>
            <div className="overflow-hidden rounded-3xl glass">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/10 text-xs uppercase tracking-wider text-fog">
                  <tr>
                    <th className="px-6 py-4">Academic year</th>
                    <th className="px-6 py-4">Proposed annual subscription</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {INSTITUTE_SUBSCRIPTION.map((row) => (
                    <tr key={row.year}>
                      <td className="px-6 py-4 font-medium">{row.year}</td>
                      <td className="px-6 py-4 text-mist">{row.fee}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Reveal>
          <Reveal className="mt-6">
            <p className="rounded-2xl border border-amber-400/20 bg-amber-500/10 px-5 py-4 text-xs leading-relaxed text-amber-100">
              Exact fee structure, eligibility, benefits and renewal conditions will be finalised before
              implementation. The subscription is a payment for access to Kavi Institute&apos;s services and
              support — it is not a placement fee or a payment in exchange for a guaranteed job.
            </p>
          </Reveal>
        </div>
      </section>

      <section id="employment" className="relative px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <SectionHeading
            eyebrow="Employment support — our approach"
            title="Preparation and opportunities, not false promises"
          />
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <Reveal>
              <ul className="grid gap-3">
                {INSTITUTE_SUPPORT_APPROACH.map((item) => (
                  <li key={item} className="flex gap-3 rounded-2xl glass px-4 py-3.5 text-sm text-mist">
                    <span className="text-indigo-300">✓</span>
                    {item}
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={0.1}>
              <div className="h-full rounded-3xl border border-rose-400/20 bg-rose-500/10 p-6 text-sm leading-relaxed text-rose-100">
                <p className="font-semibold">No guaranteed employment</p>
                <p className="mt-2">
                  Kavi Institute does not guarantee employment or promise a job to every subscriber.
                  Outcomes depend on the student&apos;s qualifications, skills, performance, employer
                  requirements and availability of opportunities.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section id="platform" className="relative px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="Independent website concept"
            title="A dedicated platform within the Kavi ecosystem"
            description="Kavi Institute will have its own website, separate from the main Kavi Solutions site, to serve as the central platform for students and partners."
          />
          <RevealStagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {INSTITUTE_PLATFORM.map((item) => (
              <RevealItem key={item}>
                <div className="h-full rounded-2xl glass px-4 py-3.5 text-sm text-mist">
                  {item}
                </div>
              </RevealItem>
            ))}
          </RevealStagger>
        </div>
      </section>

      <section id="impact" className="relative px-6 py-20">
        <div className="mx-auto max-w-5xl">
          <Reveal>
            <div className="rounded-3xl border border-indigo-400/20 bg-gradient-to-br from-indigo-600/15 to-teal-500/5 p-8 sm:p-10">
              <span className="inline-flex items-center gap-2 rounded-full bg-indigo-500/10 px-4 py-1.5 text-xs font-medium uppercase tracking-widest text-indigo-300">
                {INSTITUTE_IMPACT.title}
              </span>
              <p className="mt-5 text-base leading-relaxed text-mist">{INSTITUTE_IMPACT.body}</p>
              <p className="mt-4 text-base leading-relaxed text-mist">{INSTITUTE_IMPACT.network}</p>
              <p className="mt-6 font-display text-xl font-semibold text-white">{INSTITUTE_IMPACT.tagline}</p>
            </div>
          </Reveal>
        </div>
      </section>

      <section id="enquiry" className="relative px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <SectionHeading
            eyebrow="Enquiry"
            title="Talk to Kavi Institute"
            description="Students, parents, schools, colleges, employers and training partners can register interest here."
          />
          <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
            <div className="space-y-4">
              <div className="rounded-3xl glass p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-300">Contact</p>
                <p className="mt-3 text-sm text-mist">
                  Email: <SupportEmail href className="font-semibold text-indigo-300 hover:underline" />
                </p>
                <p className="mt-2 text-xs text-fog">{INSTITUTE_CONTACT.location}</p>
              </div>
              <div className="rounded-3xl glass p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-300">
                  Initial phase focus
                </p>
                <p className="mt-3 text-sm leading-relaxed text-mist">
                  We are starting with education and career guidance, job and internship information,
                  student registration and institutional partnerships. Subscription payments and the full
                  student portal will open after the model is finalised.
                </p>
              </div>
            </div>
            <InstituteForms />
          </div>
        </div>
      </section>
    </div>
  );
}
