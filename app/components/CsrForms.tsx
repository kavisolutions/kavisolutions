"use client";

import { useState } from "react";

import { CSR_ROLES } from "@/lib/csr-data";

const inputClass =
  "w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none transition-colors placeholder:text-fog focus:border-teal-400/60";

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
  organisation: "",
  role: CSR_ROLES[0] as string,
  focusArea: "",
  message: "",
};

export default function CsrForms() {
  const [form, setForm] = useState(empty);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const sending = status.kind === "sending";

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (sending) return;
    setStatus({ kind: "sending" });
    try {
      const res = await fetch("/api/csr/enquiries", {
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
      <h3 className="font-display text-xl font-semibold">Partner with the CSR wing</h3>
      <p className="mt-1 text-xs text-mist">
        For NGOs, CSR funders, fellows, alumni and collaborators. No documents or beneficiary data are
        requested through this form.
      </p>

      {status.kind === "sent" && (
        <p className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
          Thank you — your message has been sent. We will get back to you soon.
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
            <label className={labelClass} htmlFor="csr-name">
              Full name *
            </label>
            <input
              id="csr-name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputClass}
              placeholder="Your name"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="csr-email">
              Email *
            </label>
            <input
              id="csr-email"
              required
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={inputClass}
              placeholder="you@organisation.org"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="csr-phone">
              Phone *
            </label>
            <input
              id="csr-phone"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className={inputClass}
              placeholder="+91 …"
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="csr-organisation">
              Organisation / initiative
            </label>
            <input
              id="csr-organisation"
              value={form.organisation}
              onChange={(e) => setForm({ ...form, organisation: e.target.value })}
              className={inputClass}
              placeholder="NGO, company or initiative (optional)"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="csr-role">
              I am reaching out as
            </label>
            <select
              id="csr-role"
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className={inputClass}
            >
              {CSR_ROLES.map((role) => (
                <option key={role} value={role} className="bg-ink-soft">
                  {role}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="csr-focus">
              Focus area
            </label>
            <input
              id="csr-focus"
              value={form.focusArea}
              onChange={(e) => setForm({ ...form, focusArea: e.target.value })}
              className={inputClass}
              placeholder="e.g. Education, rural livelihoods, environment"
            />
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="csr-message">
            Tell us about the work or idea *
          </label>
          <textarea
            id="csr-message"
            required
            minLength={10}
            maxLength={2000}
            rows={4}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className={inputClass}
            placeholder="The issue, what already exists, and how you would like to collaborate."
          />
        </div>

        <button
          type="submit"
          disabled={sending}
          className="w-full rounded-xl bg-gradient-to-r from-teal-500 to-emerald-500 px-5 py-3 text-sm font-semibold text-white shadow-glow transition-transform hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {sending ? "Sending…" : "Send message"}
        </button>
        <p className="text-[11px] leading-relaxed text-fog">
          By submitting you agree that we may contact you about this enquiry. Please do not send
          beneficiary data, credentials or confidential documents through this form.
        </p>
      </form>
    </div>
  );
}
