"use client";

import { useState } from "react";

import {
  INSTITUTE_INTEREST_AREAS,
  INSTITUTE_ROLES,
  INSTITUTE_STAGES,
} from "@/lib/institute-data";

const inputClass =
  "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none transition-colors placeholder:text-fog focus:border-indigo-400/60";

const labelClass = "mb-1.5 block text-xs font-semibold text-slate-700 dark:text-mist";

type Status =
  | { kind: "idle" }
  | { kind: "sending" }
  | { kind: "sent" }
  | { kind: "error"; message: string };

const empty = {
  name: "",
  email: "",
  phone: "",
  role: INSTITUTE_ROLES[0] as string,
  stage: INSTITUTE_STAGES[0] as string,
  city: "",
  organisation: "",
  interestArea: INSTITUTE_INTEREST_AREAS[0] as string,
  message: "",
};

export default function InstituteForms() {
  const [form, setForm] = useState(empty);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const sending = status.kind === "sending";

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (sending) return;
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/institute/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        const message = Array.isArray(data?.message) ? data.message.join(" · ") : data?.message;
        setStatus({
          kind: "error",
          message: message || "Could not send your enquiry. Please email us directly.",
        });
        return;
      }
      setStatus({ kind: "sent" });
      setForm(empty);
    } catch {
      setStatus({
        kind: "error",
        message: "Could not reach the server. Check your connection and try again.",
      });
    }
  };

  return (
    <div className="rounded-3xl glass p-6 shadow-lift sm:p-8">
      <h3 className="font-display text-xl font-semibold">Register your interest</h3>
      <p className="mt-1 text-xs text-mist">
        For students, parents, schools, colleges, employers and training partners. This is an enquiry
        form — no payment is collected here.
      </p>

      {status.kind === "sent" && (
        <p className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          Thank you — your enquiry has been received. We will get back to you with next steps.
        </p>
      )}
      {status.kind === "error" && (
        <p className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {status.message}
        </p>
      )}

      <form onSubmit={submit} className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="inst-name">
              Full name *
            </label>
            <input
              id="inst-name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputClass}
              placeholder="Your name"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="inst-email">
              Email *
            </label>
            <input
              id="inst-email"
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={inputClass}
              placeholder="you@example.com"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="inst-phone">
              Phone *
            </label>
            <input
              id="inst-phone"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className={inputClass}
              placeholder="+91 …"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="inst-role">
              I am a
            </label>
            <select
              id="inst-role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className={inputClass}
            >
              {INSTITUTE_ROLES.map((role) => (
                <option key={role} value={role} className="bg-ink-soft">
                  {role}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="inst-stage">
              Current stage
            </label>
            <select
              id="inst-stage"
              value={form.stage}
              onChange={(e) => setForm({ ...form, stage: e.target.value })}
              className={inputClass}
            >
              {INSTITUTE_STAGES.map((stage) => (
                <option key={stage} value={stage} className="bg-ink-soft">
                  {stage}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="inst-city">
              City / location
            </label>
            <input
              id="inst-city"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className={inputClass}
              placeholder="e.g. Hyderabad"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="inst-organisation">
              School / college / organisation
            </label>
            <input
              id="inst-organisation"
              value={form.organisation}
              onChange={(e) => setForm({ ...form, organisation: e.target.value })}
              className={inputClass}
              placeholder="Optional"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="inst-interest">
              Interested in
            </label>
            <select
              id="inst-interest"
              value={form.interestArea}
              onChange={(e) => setForm({ ...form, interestArea: e.target.value })}
              className={inputClass}
            >
              {INSTITUTE_INTEREST_AREAS.map((area) => (
                <option key={area} value={area} className="bg-ink-soft">
                  {area}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="inst-message">
            What guidance or support are you looking for? *
          </label>
          <textarea
            id="inst-message"
            required
            minLength={10}
            maxLength={2000}
            rows={4}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className={inputClass}
            placeholder="Your course or career stage, the decision you are making, and what help you need."
          />
        </div>

        <button
          type="submit"
          disabled={sending}
          className="w-full rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-5 py-3 text-sm font-semibold text-white shadow-glow transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {sending ? "Sending…" : "Submit interest"}
        </button>
        <p className="text-[11px] leading-relaxed text-fog">
          By submitting you agree that Kavi Institute may contact you about this enquiry. The
          subscription is a service fee, not a placement fee, and does not guarantee employment.
        </p>
      </form>
    </div>
  );
}
