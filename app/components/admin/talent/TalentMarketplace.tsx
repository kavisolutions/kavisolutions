"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus, Sparkles, Trash2, Users, X } from "lucide-react";

import { AdminKpiRow, type AdminKpiItem } from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Person = {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  timezone: string;
  skills: string[];
  languages: string[];
  availability: string;
  capacityHoursPerWeek: number;
  status: string;
  engagementModel: string;
  rateAmount: number;
  rateCurrency: string;
  engagementNotes: string;
  currentAllocationPercent: number;
  remainingPercent: number;
  overAllocated: boolean;
};

type Initiative = {
  id: string;
  name: string;
  description: string;
  ownerName: string;
  ownerEmail: string;
  status: string;
  requiredSkills: string[];
  location: string;
  remoteOk: boolean;
  hoursPerWeek: number;
  budgetAmount: number;
  budgetCurrency: string;
  startDate: string;
  endDate: string;
};

type Assignment = {
  id: string;
  personId: string;
  initiativeId: string;
  role: string;
  allocationPercent: number;
  engagementModel: string;
  status: string;
  startDate: string;
  endDate: string;
  notes: string;
};

type Overview = {
  people: Person[];
  initiatives: Initiative[];
  assignments: Assignment[];
  stats: {
    people: number;
    activePeople: number;
    initiatives: number;
    openInitiatives: number;
    assignments: number;
    activeAssignments: number;
    overallocatedPeople: number;
  };
};

type Match = Person & {
  score: number;
  reasons: string[];
  skillMatches: string[];
  missingSkills: string[];
};

const ENGAGEMENT_MODELS = [
  "monthly-retainer",
  "hourly",
  "volunteer",
  "stipend",
  "mixed",
  "custom",
] as const;

const PERSON_STATUSES = ["active", "inactive", "on-leave"] as const;
const INITIATIVE_STATUSES = ["planning", "open", "active", "paused", "completed", "cancelled"] as const;
const ASSIGNMENT_STATUSES = ["proposed", "active", "paused", "completed"] as const;

const splitList = (value: string) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const emptyPerson = {
  id: "",
  name: "",
  email: "",
  phone: "",
  location: "",
  timezone: "Asia/Kolkata",
  skills: "",
  languages: "",
  availability: "",
  capacityHoursPerWeek: 40,
  status: "active",
  engagementModel: "monthly-retainer",
  rateAmount: 0,
  rateCurrency: "INR",
  engagementNotes: "",
};

const emptyInitiative = {
  id: "",
  name: "",
  description: "",
  ownerName: "",
  ownerEmail: "",
  status: "open",
  requiredSkills: "",
  location: "",
  remoteOk: true,
  hoursPerWeek: 0,
  budgetAmount: 0,
  budgetCurrency: "INR",
  startDate: "",
  endDate: "",
};

const emptyAssignment = {
  id: "",
  personId: "",
  initiativeId: "",
  role: "",
  allocationPercent: 20,
  engagementModel: "monthly-retainer",
  status: "proposed",
  startDate: "",
  endDate: "",
  notes: "",
};

const fieldClass =
  "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B101B] px-3 py-2 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-indigo-500";

const pillClass = (tone: "primary" | "success" | "warning" | "danger" | "outline") =>
  ({
    primary: "inline-flex items-center rounded-md border border-transparent bg-indigo-600 px-2.5 py-0.5 text-xs font-semibold text-white",
    success: "inline-flex items-center rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300",
    warning: "inline-flex items-center rounded-md border border-amber-500/20 bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300",
    danger: "inline-flex items-center rounded-md border border-rose-500/20 bg-rose-500/10 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:text-rose-300",
    outline: "inline-flex items-center rounded-md border border-slate-300 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200",
  })[tone];

export function TalentMarketplace() {
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState<"people" | "initiatives" | "assignments" | "match">("people");

  const [personDraft, setPersonDraft] = useState<typeof emptyPerson | null>(null);
  const [initiativeDraft, setInitiativeDraft] = useState<typeof emptyInitiative | null>(null);
  const [assignmentDraft, setAssignmentDraft] = useState<typeof emptyAssignment | null>(null);
  const [matchInitiativeId, setMatchInitiativeId] = useState("");
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await fetch("/api/talent/overview", { credentials: "include", cache: "no-store" });
      const body = (await res.json().catch(() => null)) as Overview & { message?: string };
      if (!res.ok) {
        setError(body?.message || "Could not load the talent marketplace.");
        return;
      }
      setData(body);
      setMatchInitiativeId((current) => current || body.initiatives[0]?.id || "");
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const call = async (url: string, method: string, payload?: unknown) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch(url, {
        method,
        credentials: "include",
        headers: payload ? { "Content-Type": "application/json" } : undefined,
        body: payload ? JSON.stringify(payload) : undefined,
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError(body?.message || "Request failed.");
        return false;
      }
      return true;
    } catch {
      setError("Could not reach the server. Try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const kpis: AdminKpiItem[] = useMemo(() => {
    const stats = data?.stats;
    return [
      { label: "People", value: String(stats?.people ?? 0), note: `${stats?.activePeople ?? 0} active`, icon: Users, color: "purple" },
      { label: "Open initiatives", value: String(stats?.openInitiatives ?? 0), note: `${stats?.initiatives ?? 0} total`, icon: Sparkles, color: "blue" },
      { label: "Active assignments", value: String(stats?.activeAssignments ?? 0), note: `${stats?.assignments ?? 0} total`, icon: Users, color: "emerald" },
      { label: "Over-allocated", value: String(stats?.overallocatedPeople ?? 0), note: "Above 100% allocation", icon: Users, color: "rose" },
    ];
  }, [data]);

  const personName = (id: string) => data?.people.find((person) => person.id === id)?.name ?? "Unknown";
  const initiativeName = (id: string) =>
    data?.initiatives.find((initiative) => initiative.id === id)?.name ?? "Unknown";

  async function savePerson() {
    if (!personDraft || busy) return;
    if (!personDraft.name.trim()) {
      setError("Name is required.");
      return;
    }
    const payload = {
      name: personDraft.name,
      email: personDraft.email,
      phone: personDraft.phone,
      location: personDraft.location,
      timezone: personDraft.timezone,
      skills: splitList(personDraft.skills),
      languages: splitList(personDraft.languages),
      availability: personDraft.availability,
      capacityHoursPerWeek: Number(personDraft.capacityHoursPerWeek) || 0,
      status: personDraft.status,
      engagementModel: personDraft.engagementModel,
      rateAmount: Number(personDraft.rateAmount) || 0,
      rateCurrency: personDraft.rateCurrency,
      engagementNotes: personDraft.engagementNotes,
    };
    const ok = personDraft.id
      ? await call(`/api/talent/people/${personDraft.id}`, "PATCH", payload)
      : await call("/api/talent/people", "POST", payload);
    if (ok) {
      setNotice(personDraft.id ? "Person updated." : "Person added.");
      setPersonDraft(null);
      await load();
    }
  }

  async function saveInitiative() {
    if (!initiativeDraft || busy) return;
    if (!initiativeDraft.name.trim()) {
      setError("Name is required.");
      return;
    }
    const payload = {
      name: initiativeDraft.name,
      description: initiativeDraft.description,
      ownerName: initiativeDraft.ownerName,
      ownerEmail: initiativeDraft.ownerEmail,
      status: initiativeDraft.status,
      requiredSkills: splitList(initiativeDraft.requiredSkills),
      location: initiativeDraft.location,
      remoteOk: initiativeDraft.remoteOk,
      hoursPerWeek: Number(initiativeDraft.hoursPerWeek) || 0,
      budgetAmount: Number(initiativeDraft.budgetAmount) || 0,
      budgetCurrency: initiativeDraft.budgetCurrency,
      startDate: initiativeDraft.startDate,
      endDate: initiativeDraft.endDate,
    };
    const ok = initiativeDraft.id
      ? await call(`/api/talent/initiatives/${initiativeDraft.id}`, "PATCH", payload)
      : await call("/api/talent/initiatives", "POST", payload);
    if (ok) {
      setNotice(initiativeDraft.id ? "Initiative updated." : "Initiative added.");
      setInitiativeDraft(null);
      await load();
    }
  }

  async function saveAssignment() {
    if (!assignmentDraft || busy) return;
    if (!assignmentDraft.personId || !assignmentDraft.initiativeId) {
      setError("Choose a person and an initiative.");
      return;
    }
    const payload = {
      ...(assignmentDraft.id
        ? {}
        : { personId: assignmentDraft.personId, initiativeId: assignmentDraft.initiativeId }),
      role: assignmentDraft.role,
      allocationPercent: Number(assignmentDraft.allocationPercent) || 1,
      engagementModel: assignmentDraft.engagementModel,
      status: assignmentDraft.status,
      startDate: assignmentDraft.startDate,
      endDate: assignmentDraft.endDate,
      notes: assignmentDraft.notes,
    };
    const ok = assignmentDraft.id
      ? await call(`/api/talent/assignments/${assignmentDraft.id}`, "PATCH", payload)
      : await call("/api/talent/assignments", "POST", payload);
    if (ok) {
      setNotice(assignmentDraft.id ? "Assignment updated." : "Assignment added.");
      setAssignmentDraft(null);
      await load();
    }
  }

  async function removePerson(id: string, name: string) {
    const confirmed = await confirmDialog({
      title: "Remove person?",
      description: `Remove ${name} from the talent pool? Their assignments will also be removed.`,
      confirmLabel: "Remove person",
      tone: "danger",
    });
    if (!confirmed) return;
    if (await call(`/api/talent/people/${id}`, "DELETE")) {
      setNotice("Person removed.");
      await load();
    }
  }

  async function removeInitiative(id: string, name: string) {
    const confirmed = await confirmDialog({
      title: "Remove initiative?",
      description: `Remove initiative "${name}"? Its assignments will also be removed.`,
      confirmLabel: "Remove initiative",
      tone: "danger",
    });
    if (!confirmed) return;
    if (await call(`/api/talent/initiatives/${id}`, "DELETE")) {
      setNotice("Initiative removed.");
      await load();
    }
  }

  async function removeAssignment(id: string) {
    const confirmed = await confirmDialog({
      title: "Remove assignment?",
      description: "Remove this assignment from the plan?",
      confirmLabel: "Remove assignment",
      tone: "danger",
    });
    if (!confirmed) return;
    if (await call(`/api/talent/assignments/${id}`, "DELETE")) {
      setNotice("Assignment removed.");
      await load();
    }
  }

  async function runMatch() {
    if (!matchInitiativeId) return;
    setError("");
    try {
      const res = await fetch(`/api/talent/match?initiativeId=${encodeURIComponent(matchInitiativeId)}`, {
        credentials: "include",
        cache: "no-store",
      });
      const body = (await res.json().catch(() => null)) as { matches?: Match[]; message?: string };
      if (!res.ok) {
        setError(body?.message || "Could not match candidates.");
        return;
      }
      setMatches(body.matches ?? []);
    } catch {
      setError("Could not reach the server. Try again.");
    }
  }

  const matchInitiative = data?.initiatives.find((item) => item.id === matchInitiativeId) ?? null;

  return (
    <div className="space-y-5">
      <AdminKpiRow items={kpis} />

      {error && (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-600 dark:text-rose-300">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] p-1">
          {(["people", "initiatives", "assignments", "match"] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors",
                tab === key
                  ? "bg-indigo-600 text-white"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800",
              )}
            >
              {key}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          {tab === "people" && (
            <Button onClick={() => setPersonDraft({ ...emptyPerson })}>
              <Plus className="h-4 w-4" /> Add person
            </Button>
          )}
          {tab === "initiatives" && (
            <Button onClick={() => setInitiativeDraft({ ...emptyInitiative })}>
              <Plus className="h-4 w-4" /> Add initiative
            </Button>
          )}
          {tab === "assignments" && (
            <Button
              onClick={() =>
                setAssignmentDraft({
                  ...emptyAssignment,
                  personId: data?.people[0]?.id ?? "",
                  initiativeId: data?.initiatives[0]?.id ?? "",
                })
              }
            >
              <Plus className="h-4 w-4" /> Add assignment
            </Button>
          )}
        </div>
      </div>

      {loading && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] p-8 text-center text-sm text-slate-500">
          Loading talent marketplace...
        </div>
      )}

      {!loading && data && tab === "people" && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726]">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0C121E]/60 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Person</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Skills</th>
                <th className="px-4 py-3">Engagement</th>
                <th className="px-4 py-3">Allocation</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.people.map((person) => (
                <tr key={person.id}>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-slate-900 dark:text-white">{person.name}</p>
                    <p className="text-xs text-slate-500">{person.email || person.phone || "—"} · {person.status}</p>
                  </td>
                  <td className="px-4 py-4 text-slate-600 dark:text-slate-300">{person.location || "—"}</td>
                  <td className="px-4 py-4">
                    <div className="flex flex-wrap gap-1">
                      {person.skills.slice(0, 4).map((skill) => (
                        <span key={skill} className={pillClass("primary")}>{skill}</span>
                      ))}
                      {person.skills.length > 4 && <span className="text-xs text-slate-500">+{person.skills.length - 4}</span>}
                    </div>
                  </td>
                  <td className="px-4 py-4 text-xs text-slate-600 dark:text-slate-300">
                    {person.engagementModel}
                    {person.rateAmount > 0 ? ` · ${person.rateCurrency} ${person.rateAmount}` : ""}
                  </td>
                  <td className="px-4 py-4">
                    <span className={pillClass(person.overAllocated ? "danger" : person.currentAllocationPercent > 0 ? "warning" : "success")}>
                      {person.currentAllocationPercent}% used · {person.remainingPercent}% free
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          setPersonDraft({
                            id: person.id,
                            name: person.name,
                            email: person.email,
                            phone: person.phone,
                            location: person.location,
                            timezone: person.timezone,
                            skills: person.skills.join(", "),
                            languages: person.languages.join(", "),
                            availability: person.availability,
                            capacityHoursPerWeek: person.capacityHoursPerWeek,
                            status: person.status,
                            engagementModel: person.engagementModel,
                            rateAmount: person.rateAmount,
                            rateCurrency: person.rateCurrency,
                            engagementNotes: person.engagementNotes,
                          })
                        }
                      >
                        Edit
                      </Button>
                      <button
                        type="button"
                        onClick={() => void removePerson(person.id, person.name)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                        aria-label={`Remove ${person.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {data.people.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                    No people yet. Add team members, fellows or freelancers interested in initiatives.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {!loading && data && tab === "initiatives" && (
        <div className="grid gap-4 md:grid-cols-2">
          {data.initiatives.map((initiative) => (
            <article key={initiative.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-white">{initiative.name}</h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {initiative.ownerName || "No owner"} {initiative.ownerEmail ? `· ${initiative.ownerEmail}` : ""}
                  </p>
                </div>
                <span className={pillClass(initiative.status === "completed" ? "success" : initiative.status === "paused" ? "warning" : "primary")}>
                  {initiative.status}
                </span>
              </div>
              {initiative.description && (
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{initiative.description}</p>
              )}
              <div className="mt-4 flex flex-wrap gap-1.5">
                {initiative.requiredSkills.map((skill) => (
                  <span key={skill} className={pillClass("outline")}>{skill}</span>
                ))}
              </div>
              <p className="mt-4 text-xs text-slate-500">
                {initiative.location || "Any location"} · {initiative.remoteOk ? "Remote OK" : "On-site"} ·{" "}
                {initiative.hoursPerWeek || "—"} h/week ·{" "}
                {initiative.budgetAmount > 0 ? `${initiative.budgetCurrency} ${initiative.budgetAmount}` : "Budget not set"}
              </p>
              <div className="mt-4 flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    setInitiativeDraft({
                      id: initiative.id,
                      name: initiative.name,
                      description: initiative.description,
                      ownerName: initiative.ownerName,
                      ownerEmail: initiative.ownerEmail,
                      status: initiative.status,
                      requiredSkills: initiative.requiredSkills.join(", "),
                      location: initiative.location,
                      remoteOk: initiative.remoteOk,
                      hoursPerWeek: initiative.hoursPerWeek,
                      budgetAmount: initiative.budgetAmount,
                      budgetCurrency: initiative.budgetCurrency,
                      startDate: initiative.startDate,
                      endDate: initiative.endDate,
                    })
                  }
                >
                  Edit
                </Button>
                <button
                  type="button"
                  onClick={() => void removeInitiative(initiative.id, initiative.name)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                  aria-label={`Remove ${initiative.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
          {data.initiatives.length === 0 && (
            <p className="col-span-full rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
              No initiatives yet. Create one to start matching available people.
            </p>
          )}
        </div>
      )}

      {!loading && data && tab === "assignments" && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726]">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0C121E]/60 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Person</th>
                <th className="px-4 py-3">Initiative</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Allocation</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.assignments.map((assignment) => (
                <tr key={assignment.id}>
                  <td className="px-5 py-4 font-medium text-slate-900 dark:text-white">{personName(assignment.personId)}</td>
                  <td className="px-4 py-4 text-slate-600 dark:text-slate-300">{initiativeName(assignment.initiativeId)}</td>
                  <td className="px-4 py-4 text-slate-600 dark:text-slate-300">{assignment.role || "—"}</td>
                  <td className="px-4 py-4 font-mono text-xs">{assignment.allocationPercent}%</td>
                  <td className="px-4 py-4">
                    <span className={pillClass(assignment.status === "active" ? "success" : assignment.status === "paused" ? "warning" : "primary")}>
                      {assignment.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex justify-end gap-1">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          setAssignmentDraft({
                            id: assignment.id,
                            personId: assignment.personId,
                            initiativeId: assignment.initiativeId,
                            role: assignment.role,
                            allocationPercent: assignment.allocationPercent,
                            engagementModel: assignment.engagementModel,
                            status: assignment.status,
                            startDate: assignment.startDate,
                            endDate: assignment.endDate,
                            notes: assignment.notes,
                          })
                        }
                      >
                        Edit
                      </Button>
                      <button
                        type="button"
                        onClick={() => void removeAssignment(assignment.id)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                        aria-label="Remove assignment"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {data.assignments.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-sm text-slate-500">
                    No assignments yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {!loading && data && tab === "match" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] p-4">
            <div className="min-w-[260px] flex-1">
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300" htmlFor="talent-match-initiative">
                Initiative
              </label>
              <select
                id="talent-match-initiative"
                value={matchInitiativeId}
                onChange={(event) => {
                  setMatchInitiativeId(event.target.value);
                  setMatches(null);
                }}
                className={fieldClass}
              >
                {data.initiatives.map((initiative) => (
                  <option key={initiative.id} value={initiative.id}>
                    {initiative.name}
                  </option>
                ))}
              </select>
            </div>
            <Button type="button" onClick={() => void runMatch()} disabled={!matchInitiativeId}>
              <Sparkles className="h-4 w-4" /> Rank available people
            </Button>
          </div>

          {matchInitiative && (
            <p className="text-xs text-slate-500">
              Matching for <strong>{matchInitiative.name}</strong> · required skills:{" "}
              {matchInitiative.requiredSkills.join(", ") || "none"} · {matchInitiative.location || "any location"} ·{" "}
              {matchInitiative.remoteOk ? "remote OK" : "on-site"}
            </p>
          )}

          {matches && (
            <div className="grid gap-3">
              {matches.map((match) => (
                <article key={match.id} className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">{match.name}</h3>
                      <p className="text-xs text-slate-500">
                        {match.location || "Location not set"} · {match.engagementModel} ·{" "}
                        {match.currentAllocationPercent}% allocated ({match.remainingPercent}% free)
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={pillClass(match.score >= 70 ? "success" : match.score >= 40 ? "warning" : "outline")}>
                        Score {match.score}/100
                      </span>
                      <Button
                        size="sm"
                        onClick={() => {
                          setAssignmentDraft({
                            ...emptyAssignment,
                            personId: match.id,
                            initiativeId: matchInitiativeId,
                            role: matchInitiative?.name ?? "",
                            engagementModel: match.engagementModel,
                            status: "proposed",
                          });
                        }}
                      >
                        Propose assignment
                      </Button>
                    </div>
                  </div>
                  <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {match.reasons.map((reason) => (
                      <li key={reason}>• {reason}</li>
                    ))}
                  </ul>
                </article>
              ))}
              {matches.length === 0 && (
                <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                  No people in the pool yet.
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Person modal */}
      {personDraft && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                {personDraft.id ? "Edit person" : "Add person"}
              </h2>
              <button type="button" onClick={() => setPersonDraft(null)} aria-label="Close" className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Name *</label>
                <Input value={personDraft.name} onChange={(e) => setPersonDraft({ ...personDraft, name: e.target.value })} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Email</label>
                <Input type="email" value={personDraft.email} onChange={(e) => setPersonDraft({ ...personDraft, email: e.target.value })} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Phone</label>
                <Input value={personDraft.phone} onChange={(e) => setPersonDraft({ ...personDraft, phone: e.target.value })} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Location</label>
                <Input value={personDraft.location} onChange={(e) => setPersonDraft({ ...personDraft, location: e.target.value })} placeholder="Bengaluru, Hyderabad…" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Skills (comma separated)</label>
                <Input value={personDraft.skills} onChange={(e) => setPersonDraft({ ...personDraft, skills: e.target.value })} placeholder="React, Node, Research" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Languages (comma separated)</label>
                <Input value={personDraft.languages} onChange={(e) => setPersonDraft({ ...personDraft, languages: e.target.value })} placeholder="English, Telugu" />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Status</label>
                <select className={fieldClass} value={personDraft.status} onChange={(e) => setPersonDraft({ ...personDraft, status: e.target.value })}>
                  {PERSON_STATUSES.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Engagement model</label>
                <select className={fieldClass} value={personDraft.engagementModel} onChange={(e) => setPersonDraft({ ...personDraft, engagementModel: e.target.value })}>
                  {ENGAGEMENT_MODELS.map((model) => (
                    <option key={model} value={model}>{model}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Capacity (hours / week)</label>
                <Input type="number" min={0} max={168} value={personDraft.capacityHoursPerWeek} onChange={(e) => setPersonDraft({ ...personDraft, capacityHoursPerWeek: Number(e.target.value) })} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Rate amount (optional)</label>
                <Input type="number" min={0} value={personDraft.rateAmount} onChange={(e) => setPersonDraft({ ...personDraft, rateAmount: Number(e.target.value) })} />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold">Availability & engagement notes</label>
                <textarea className={fieldClass} rows={3} value={personDraft.availability} onChange={(e) => setPersonDraft({ ...personDraft, availability: e.target.value })} placeholder="Evenings and weekends; available from next month…" />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setPersonDraft(null)}>Cancel</Button>
              <Button type="button" disabled={busy} onClick={() => void savePerson()}>Save person</Button>
            </div>
          </div>
        </div>
      )}

      {/* Initiative modal */}
      {initiativeDraft && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                {initiativeDraft.id ? "Edit initiative" : "Add initiative"}
              </h2>
              <button type="button" onClick={() => setInitiativeDraft(null)} aria-label="Close" className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold">Name *</label>
                <Input value={initiativeDraft.name} onChange={(e) => setInitiativeDraft({ ...initiativeDraft, name: e.target.value })} />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold">Description</label>
                <textarea className={fieldClass} rows={3} value={initiativeDraft.description} onChange={(e) => setInitiativeDraft({ ...initiativeDraft, description: e.target.value })} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Owner name</label>
                <Input value={initiativeDraft.ownerName} onChange={(e) => setInitiativeDraft({ ...initiativeDraft, ownerName: e.target.value })} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Owner email</label>
                <Input type="email" value={initiativeDraft.ownerEmail} onChange={(e) => setInitiativeDraft({ ...initiativeDraft, ownerEmail: e.target.value })} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Status</label>
                <select className={fieldClass} value={initiativeDraft.status} onChange={(e) => setInitiativeDraft({ ...initiativeDraft, status: e.target.value })}>
                  {INITIATIVE_STATUSES.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Required skills (comma separated)</label>
                <Input value={initiativeDraft.requiredSkills} onChange={(e) => setInitiativeDraft({ ...initiativeDraft, requiredSkills: e.target.value })} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Location</label>
                <Input value={initiativeDraft.location} onChange={(e) => setInitiativeDraft({ ...initiativeDraft, location: e.target.value })} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Hours per week needed</label>
                <Input type="number" min={0} value={initiativeDraft.hoursPerWeek} onChange={(e) => setInitiativeDraft({ ...initiativeDraft, hoursPerWeek: Number(e.target.value) })} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Budget amount (optional)</label>
                <Input type="number" min={0} value={initiativeDraft.budgetAmount} onChange={(e) => setInitiativeDraft({ ...initiativeDraft, budgetAmount: Number(e.target.value) })} />
              </div>
              <label className="flex items-center gap-2 text-sm sm:col-span-2">
                <input type="checkbox" checked={initiativeDraft.remoteOk} onChange={(e) => setInitiativeDraft({ ...initiativeDraft, remoteOk: e.target.checked })} />
                Remote / location-flexible
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setInitiativeDraft(null)}>Cancel</Button>
              <Button type="button" disabled={busy} onClick={() => void saveInitiative()}>Save initiative</Button>
            </div>
          </div>
        </div>
      )}

      {/* Assignment modal */}
      {assignmentDraft && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
          <div className="my-8 w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                {assignmentDraft.id ? "Edit assignment" : "Add assignment"}
              </h2>
              <button type="button" onClick={() => setAssignmentDraft(null)} aria-label="Close" className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Person</label>
                <select
                  className={fieldClass}
                  value={assignmentDraft.personId}
                  disabled={Boolean(assignmentDraft.id)}
                  onChange={(e) => setAssignmentDraft({ ...assignmentDraft, personId: e.target.value })}
                >
                  {data?.people.map((person) => (
                    <option key={person.id} value={person.id}>{person.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Initiative</label>
                <select
                  className={fieldClass}
                  value={assignmentDraft.initiativeId}
                  disabled={Boolean(assignmentDraft.id)}
                  onChange={(e) => setAssignmentDraft({ ...assignmentDraft, initiativeId: e.target.value })}
                >
                  {data?.initiatives.map((initiative) => (
                    <option key={initiative.id} value={initiative.id}>{initiative.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Role</label>
                <Input value={assignmentDraft.role} onChange={(e) => setAssignmentDraft({ ...assignmentDraft, role: e.target.value })} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Allocation %</label>
                <Input type="number" min={1} max={200} value={assignmentDraft.allocationPercent} onChange={(e) => setAssignmentDraft({ ...assignmentDraft, allocationPercent: Number(e.target.value) })} />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Engagement model</label>
                <select className={fieldClass} value={assignmentDraft.engagementModel} onChange={(e) => setAssignmentDraft({ ...assignmentDraft, engagementModel: e.target.value })}>
                  {ENGAGEMENT_MODELS.map((model) => (
                    <option key={model} value={model}>{model}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Status</label>
                <select className={fieldClass} value={assignmentDraft.status} onChange={(e) => setAssignmentDraft({ ...assignmentDraft, status: e.target.value })}>
                  {ASSIGNMENT_STATUSES.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold">Notes</label>
                <textarea className={fieldClass} rows={2} value={assignmentDraft.notes} onChange={(e) => setAssignmentDraft({ ...assignmentDraft, notes: e.target.value })} />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setAssignmentDraft(null)}>Cancel</Button>
              <Button type="button" disabled={busy} onClick={() => void saveAssignment()}>Save assignment</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
