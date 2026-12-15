"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AlertOctagon,
  Award,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Download,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Save,
  Search,
  Settings2,
  Trash2,
  UserRound,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { apiErrorMessage } from "@/lib/api-error";
import {
  FELLOWSHIP_APPLICATION_STAGES,
  FELLOWSHIP_STAGE_LABELS,
  FELLOWSHIP_STAGE_TONES,
  type FellowshipApplicationStage,
} from "@/lib/fellowship-application";
import {
  FELLOWSHIP_POLICY_DEFAULTS,
  type FellowshipPolicy,
} from "@/lib/fellowship-policy";
import AlumniPanel from "@/components/admin/fellowship/AlumniPanel";
import CasesPanel from "@/components/admin/fellowship/CasesPanel";
import DashboardPanel from "@/components/admin/fellowship/DashboardPanel";
import DeliveryPanel from "@/components/admin/fellowship/DeliveryPanel";
import InterviewsPanel from "@/components/admin/fellowship/InterviewsPanel";
import { LeadInbox } from "@/components/admin/leads/LeadInbox";
import { ServiceCertificatesPanel } from "@/components/admin/core/ServiceCertificatesPanel";
import { ServiceProjectsPanel } from "@/components/admin/core/ServiceProjectsPanel";
import MentorsPanel from "@/components/admin/fellowship/MentorsPanel";
import OnboardingPanel from "@/components/admin/fellowship/OnboardingPanel";
import ReviewsPanel from "@/components/admin/fellowship/ReviewsPanel";
import {
  AdminShell,
  AdminKpiRow,
  AdminToolbar,
  AdminPagination,
  type AdminKpiItem,
} from "@/components/admin/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { promptDialog } from "@/components/ui/confirm-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ADMIN_SERVICES_GROUP,
  FELLOWSHIP_WORKSPACE_GROUP,
} from "@/lib/admin-nav";
import { cn } from "@/lib/utils";

type Application = {
  id: string;
  reference: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  candidateStatus: string;
  track: string;
  motivation: string;
  fullTime: boolean;
  vipassana: boolean;
  fieldWork: boolean;
  termsAccepted: boolean;
  cohort: string;
  stage: FellowshipApplicationStage;
  offerExpiresAt: string | null;
  offerReminderSentAt: string | null;
  waitlistPosition: number | null;
  waitlistExpiresAt: string | null;
  completedAt: string | null;
  candidateToken: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

const NAV_GROUPS = [FELLOWSHIP_WORKSPACE_GROUP, ADMIN_SERVICES_GROUP];

function SectionHeader({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/10 text-violet-500 ring-1 ring-violet-500/20">
          <Icon className="h-5 w-5" />
        </span>
        <div>
          <CardTitle className="text-sm font-semibold">{title}</CardTitle>
          {description && (
            <p className="mt-1 text-xs text-muted-foreground">{description}</p>
          )}
        </div>
      </div>
      {children ? <div className="flex items-center gap-2">{children}</div> : null}
    </div>
  );
}

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <span className="mb-1.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
      <span className="h-3 w-0.5 rounded-full bg-violet-500" />
      {children}
    </span>
  );
}

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

const withCookies = (extra: RequestInit = {}): RequestInit => ({
  credentials: "include",
  ...extra,
});

const toLocalInput = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
};

export default function FellowshipApplicationsAdmin() {
  const { session, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<
    | "dashboard"
    | "applications"
    | "reviews"
    | "interviews"
    | "mentors"
    | "fellowship"
    | "onboarding"
    | "alumni"
    | "cases"
    | "projects"
    | "certificates"
    | "lead-inbox"
  >("dashboard");
  const [applications, setApplications] = useState<Application[]>([]);
  const [selectedID, setSelectedID] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [appPage, setAppPage] = useState(1);
  const [appPageSize, setAppPageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const [checkedIDs, setCheckedIDs] = useState<string[]>([]);
  const [bulkStage, setBulkStage] =
    useState<FellowshipApplicationStage>("review");
  const [bulkSaving, setBulkSaving] = useState(false);
  const [draft, setDraft] = useState<{
    stage: FellowshipApplicationStage;
    cohort: string;
    notes: string;
    offerExpiresAt: string;
    waitlistPosition: string;
    waitlistExpiresAt: string;
  } | null>(null);
  const [policy, setPolicy] = useState<FellowshipPolicy | null>(null);
  const [policyDraft, setPolicyDraft] = useState<FellowshipPolicy>(
    FELLOWSHIP_POLICY_DEFAULTS,
  );
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [response, policyResponse] = await Promise.all([
        fetch("/api/fellowship-applications", withCookies()),
        fetch("/api/fellowship-policy", withCookies()),
      ]);
      if (
        response.status === 401 ||
        response.status === 403 ||
        policyResponse.status === 401 ||
        policyResponse.status === 403
      ) {
        setForbidden(true);
        return;
      }
      if (!response.ok) throw new Error("Could not load applications");

      const data = (await response.json()) as { applications?: Application[] };
      setApplications(data.applications ?? []);

      if (policyResponse.ok) {
        const policyData = (await policyResponse.json()) as {
          policy?: FellowshipPolicy;
        };
        if (policyData.policy) {
          setPolicy(policyData.policy);
          setPolicyDraft(policyData.policy);
        }
      }

      setForbidden(false);
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!session) return;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [authLoading, load, session]);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return applications.filter((application) => {
      const matchesStage =
        stageFilter === "all" || application.stage === stageFilter;
      const haystack =
        `${application.name} ${application.email} ${application.reference} ${application.track} ${application.city}`.toLowerCase();
      return matchesStage && (!search || haystack.includes(search));
    });
  }, [applications, query, stageFilter]);

  useEffect(() => {
    setAppPage(1);
  }, [query, stageFilter]);

  const totalAppPages = Math.max(1, Math.ceil(filtered.length / appPageSize));
  const paginatedApplications = useMemo(() => {
    const start = (appPage - 1) * appPageSize;
    return filtered.slice(start, start + appPageSize);
  }, [filtered, appPage, appPageSize]);

  const exportApplicationsCsv = () => {
    const headers = ["Reference", "Name", "Email", "Phone", "City", "Track", "Stage", "Cohort", "Applied"];
    const rows = filtered.map((a) => [
      a.reference,
      a.name,
      a.email,
      a.phone,
      a.city,
      a.track,
      FELLOWSHIP_STAGE_LABELS[a.stage] ?? a.stage,
      a.cohort,
      new Date(a.createdAt).toLocaleDateString(),
    ]);
    const csvContent = [
      headers.join(","),
      ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kavi-fellowship-applications-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  const selected = applications.find((application) => application.id === selectedID) ?? null;

  const select = (application: Application) => {
    setSelectedID(application.id);
    setDraft({
      stage: application.stage,
      cohort: application.cohort,
      notes: application.notes,
      offerExpiresAt: application.offerExpiresAt
        ? toLocalInput(application.offerExpiresAt)
        : "",
      waitlistPosition:
        application.waitlistPosition !== null
          ? String(application.waitlistPosition)
          : "",
      waitlistExpiresAt: application.waitlistExpiresAt
        ? toLocalInput(application.waitlistExpiresAt)
        : "",
    });
    setNotice("");
    setError("");
  };

  const save = async () => {
    if (!selected || !draft || saving) return;
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/fellowship-applications/${selected.id}`,
        withCookies({
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            stage: draft.stage,
            cohort: draft.cohort,
            notes: draft.notes,
            offerExpiresAt: draft.offerExpiresAt
              ? new Date(draft.offerExpiresAt).toISOString()
              : null,
            waitlistPosition: draft.waitlistPosition
              ? Number(draft.waitlistPosition)
              : null,
            waitlistExpiresAt: draft.waitlistExpiresAt
              ? new Date(draft.waitlistExpiresAt).toISOString()
              : null,
          }),
        }),
      );
      const data = (await response.json().catch(() => null)) as {
        application?: Application;
        message?: string;
      } | null;

      if (!response.ok || !data?.application) {
        throw new Error(apiErrorMessage(data, "Could not save the application."));
      }

      setApplications((current) =>
        current.map((application) =>
          application.id === data.application!.id ? data.application! : application,
        ),
      );
      setNotice("Application updated.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  const removeApplication = async () => {
    if (!selected) return;
    const confirmation = await promptDialog({
      title: "Delete application?",
      description: `Permanently delete ${selected.name}'s application and related records. This cannot be undone.`,
      label: "Type DELETE to confirm",
      placeholder: "DELETE",
      requiredValue: "DELETE",
      confirmLabel: "Delete application",
      tone: "danger",
    });
    if (confirmation !== "DELETE") return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/fellowship-applications/${selected.id}`, {
        ...withCookies({ method: "DELETE" }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as
          | { message?: string }
          | null;
        throw new Error(apiErrorMessage(data, "Could not delete the application."));
      }
      setApplications((current) =>
        current.filter((application) => application.id !== selected.id),
      );
      setSelectedID(null);
      setDraft(null);
      setNotice("Application and related records deleted.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete.");
    } finally {
      setSaving(false);
    }
  };

  const bulkApply = async () => {
    if (!checkedIDs.length) return;
    setBulkSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/fellowship-applications/bulk", {
        ...withCookies({
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids: checkedIDs, stage: bulkStage }),
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        applications?: Application[];
        changed?: number;
        message?: string;
      } | null;
      if (!response.ok || !data?.applications) {
        throw new Error(apiErrorMessage(data, "Could not update the applications."));
      }
      const byId = new Map(
        data.applications.map((application) => [application.id, application]),
      );
      setApplications((current) =>
        current.map((application) => byId.get(application.id) ?? application),
      );
      setNotice(`${data.changed ?? checkedIDs.length} application(s) updated.`);
      setCheckedIDs([]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update.");
    } finally {
      setBulkSaving(false);
    }
  };

  const savePolicy = async () => {
    if (savingPolicy) return;
    setSavingPolicy(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        "/api/fellowship-policy",
        withCookies({
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(policyDraft),
        }),
      );
      const data = (await response.json().catch(() => null)) as {
        policy?: FellowshipPolicy;
        message?: string;
      } | null;

      if (!response.ok || !data?.policy) {
        throw new Error(apiErrorMessage(data, "Could not save the policy terms."));
      }

      setPolicy(data.policy);
      setPolicyDraft(data.policy);
      setNotice("Cohort terms updated.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save.");
    } finally {
      setSavingPolicy(false);
    }
  };

  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <Loader2 className="h-6 w-6 animate-spin text-violet-500" />
      </main>
    );
  }

  if (!session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
        <Card className="w-full max-w-md rounded-2xl">
          <CardHeader>
            <CardTitle>Fellowship applications</CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href="/login?next=/admin/fellowship"
              className="text-sm font-medium text-violet-600 hover:underline"
            >
              Sign in to continue
            </Link>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (forbidden) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
        <Card className="w-full max-w-md rounded-2xl">
          <CardHeader>
            <CardTitle>Access denied</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {session.user.email} is not listed as an administrator.
          </CardContent>
        </Card>
      </main>
    );
  }

  const fellowshipKpis: AdminKpiItem[] = [
    {
      label: "Total Applications",
      value: applications.length,
      note: "All applicant submissions",
      icon: Users,
      color: "purple",
    },
    {
      label: "In Review / Interview",
      value: applications.filter((a) =>
        ["review", "interview"].includes(a.stage),
      ).length,
      note: "Active pipeline stages",
      icon: CheckCircle2,
      color: "emerald",
    },
    {
      label: "Offers Extended",
      value: applications.filter((a) => a.stage === "offer" || a.stage === "accepted").length,
      note: "Admitted fellows",
      icon: Award,
      color: "amber",
    },
    {
      label: "Active Cohorts",
      value: new Set(applications.map((a) => a.cohort).filter(Boolean)).size || 1,
      note: "Fellowship cohorts",
      icon: GraduationCap,
      color: "cyan",
    },
  ];

  return (
    <AdminShell
      title="Fellowship Programme"
      subtitle="Admissions pipeline, candidate reviews, mentors, interviews and alumni operations"
      headerIcon={GraduationCap}
      breadcrumb="Services > Fellowship Programme"
      groups={NAV_GROUPS}
      activeKey={tab}
      activeServiceKey="service-fellowship"
      requiredPermission="service.fellowship"
      onNavigate={(key) => {
        setTab(
          key as
            | "dashboard"
            | "applications"
            | "reviews"
            | "interviews"
            | "mentors"
            | "fellowship"
            | "onboarding"
            | "alumni"
            | "cases"
            | "projects"
            | "certificates"
            | "lead-inbox",
        );
        setError("");
        setNotice("");
      }}
      liveHref="/fellowship"
      actions={
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={exportApplicationsCsv}
            className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-[#131B2E] hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2 transition-all shadow-sm"
          >
            <Download className="h-4 w-4" />
            <span>Export</span>
            <span className="text-xs text-slate-400">⌄</span>
          </button>
          <Button
            variant="outline"
            size="icon"
            onClick={() => void load()}
            disabled={loading}
            title="Refresh applications"
            aria-label="Refresh applications"
            className="h-10 w-10 rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>
        </div>
      }
      kpiStrip={<AdminKpiRow items={fellowshipKpis} />}
    >

      {(error || notice) && (
        <div
          className={cn(
            "mb-5 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs",
            error
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-600",
          )}
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/10">
            {error ? (
              <AlertOctagon className="h-3 w-3" />
            ) : (
              <Check className="h-3 w-3" />
            )}
          </span>
          {error || notice}
        </div>
      )}

      {tab === "applications" && (
        <div className="space-y-4">
          <Card className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111726]/90 shadow-sm">
            <CardHeader className="border-b border-slate-200 dark:border-slate-800/80 p-5">
              <SectionHeader
                icon={Settings2}
                title="Cohort and policy terms"
                description="These values appear in the public “Cohort terms” panel and guide."
              >
                <label className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {policyOpen ? "Hide" : "Edit terms"}
                  <Switch
                    checked={policyOpen}
                    onCheckedChange={setPolicyOpen}
                    aria-label="Edit terms"
                  />
                </label>
              </SectionHeader>
            </CardHeader>
            {policyOpen && (
              <CardContent className="p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  {(
                    [
                      ["fee", "Fee / contribution"],
                      ["scholarship", "Scholarship"],
                      ["stipend", "Stipend"],
                      ["accommodation", "Accommodation and food"],
                      ["insurance", "Insurance / medical"],
                      ["eligibility", "Eligibility"],
                      ["leave", "Leave"],
                      ["cohortNote", "Location / residency"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="block">
                      <FieldLabel>{label}</FieldLabel>
                      <textarea
                        value={policyDraft[key]}
                        onChange={(event) =>
                          setPolicyDraft({ ...policyDraft, [key]: event.target.value })
                        }
                        rows={3}
                        className="w-full resize-y rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 px-3 py-2 text-xs text-slate-900 dark:text-white outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500/40"
                      />
                    </label>
                  ))}
                  <label className="block">
                    <FieldLabel>Next intake</FieldLabel>
                    <Input
                      value={policyDraft.nextIntake}
                      onChange={(event) =>
                        setPolicyDraft({ ...policyDraft, nextIntake: event.target.value })
                      }
                      className="rounded-xl border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 text-slate-900 dark:text-white"
                    />
                  </label>
                  <label className="block">
                    <FieldLabel>Seats</FieldLabel>
                    <Input
                      value={policyDraft.seats}
                      onChange={(event) =>
                        setPolicyDraft({ ...policyDraft, seats: event.target.value })
                      }
                      className="rounded-xl border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 text-slate-900 dark:text-white"
                    />
                  </label>
                </div>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800/80 pt-4">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {policy?.updatedAt
                      ? `Last updated ${new Date(policy.updatedAt).toLocaleString()}`
                      : "Using default terms"}
                  </span>
                  <Button
                    onClick={() => void savePolicy()}
                    disabled={savingPolicy}
                    className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
                  >
                    {savingPolicy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Save terms
                  </Button>
                </div>
              </CardContent>
            )}
          </Card>

          {/* Search & Filter Toolbar */}
          <AdminToolbar
            searchQuery={query}
            onSearchChange={setQuery}
            searchPlaceholder="Search applicant name, email, reference, or track..."
            filters={
              <>
                <Select value={stageFilter} onValueChange={setStageFilter}>
                  <SelectTrigger className="h-10 w-[150px] sm:w-[170px] rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700">
                    <SelectValue placeholder="All stages" />
                  </SelectTrigger>
                  <SelectContent className="border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-900 dark:text-white">
                    <SelectItem value="all">All stages</SelectItem>
                    {FELLOWSHIP_APPLICATION_STAGES.map((stage) => (
                      <SelectItem key={stage} value={stage}>
                        {FELLOWSHIP_STAGE_LABELS[stage]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={String(appPageSize)}
                  onValueChange={(v) => {
                    setAppPageSize(Number(v));
                    setAppPage(1);
                  }}
                >
                  <SelectTrigger className="h-10 w-[80px] rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700">
                    <SelectValue placeholder="10" />
                  </SelectTrigger>
                  <SelectContent className="border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-900 dark:text-white">
                    <SelectItem value="5">5</SelectItem>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                  </SelectContent>
                </Select>
              </>
            }
          />

          {checkedIDs.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-indigo-200 dark:border-indigo-500/30 bg-indigo-50 dark:bg-indigo-500/10 p-3">
              <Badge className="rounded-full bg-indigo-600 text-white">
                {checkedIDs.length} selected
              </Badge>
              <Select
                value={bulkStage}
                onValueChange={(value) =>
                  setBulkStage(value as FellowshipApplicationStage)
                }
              >
                <SelectTrigger className="h-8 w-[160px] rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111726] text-xs text-slate-900 dark:text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-900 dark:text-white">
                  {FELLOWSHIP_APPLICATION_STAGES.map((stage) => (
                    <SelectItem key={stage} value={stage}>
                      {FELLOWSHIP_STAGE_LABELS[stage]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                size="sm"
                onClick={() => void bulkApply()}
                disabled={bulkSaving}
                className="rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
              >
                {bulkSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : null}
                Apply to selected
              </Button>
              <Button
                variant="ghost"
                size="icon"
                title="Clear selection"
                aria-label="Clear selection"
                onClick={() => setCheckedIDs([])}
                className="h-8 w-8 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111726]/90 overflow-hidden shadow-sm dark:shadow-xl dark:shadow-black/20">
              <Table>
                <TableHeader className="bg-slate-50 dark:bg-[#0C121E]/60 border-b border-slate-200 dark:border-slate-800/80">
                  <TableRow className="border-slate-200 dark:border-slate-800/80 hover:bg-transparent">
                    <TableHead className="w-10 pl-6 py-4">
                      <span className="sr-only">Select</span>
                    </TableHead>
                    <TableHead className="py-4 font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Applicant
                    </TableHead>
                    <TableHead className="py-4 font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Stage
                    </TableHead>
                    <TableHead className="hidden py-4 font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 md:table-cell">
                      Track
                    </TableHead>
                    <TableHead className="hidden py-4 font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 sm:table-cell">
                      Applied
                    </TableHead>
                    <TableHead className="w-14 pr-6 py-4 text-right font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Action
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading && applications.length === 0 ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell colSpan={6} className="py-12 text-center">
                        <Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-400" />
                      </TableCell>
                    </TableRow>
                  ) : paginatedApplications.length === 0 ? (
                    <TableRow className="hover:bg-transparent">
                      <TableCell
                        colSpan={6}
                        className="h-36 text-center text-sm text-slate-500 dark:text-slate-400"
                      >
                        No applications match this view.
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedApplications.map((application) => {
                      const color = FELLOWSHIP_STAGE_TONES[application.stage];
                      const active = selectedID === application.id;
                      return (
                        <TableRow
                          key={application.id}
                          data-state={active ? "selected" : undefined}
                          onClick={() => select(application)}
                          className={cn(
                            "cursor-pointer border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors",
                            active && "bg-indigo-50 dark:bg-indigo-500/10",
                          )}
                        >
                          <TableCell
                            className="pl-6 py-4"
                            onClick={(event) => event.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              aria-label={`Select ${application.name}`}
                              checked={checkedIDs.includes(application.id)}
                              onChange={(event) =>
                                setCheckedIDs((current) =>
                                  event.target.checked
                                    ? [...current, application.id]
                                    : current.filter((id) => id !== application.id),
                                )
                              }
                              className="h-4 w-4 rounded border-slate-300 dark:border-slate-700 accent-indigo-600"
                            />
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="flex items-center gap-3.5">
                              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500/10 dark:bg-indigo-500/15 text-xs font-bold text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-500/20 dark:ring-indigo-500/25">
                                {initials(application.name)}
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                                  {application.name}
                                </p>
                                <p className="truncate font-mono text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                  {application.reference} · {application.email}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <Badge
                              variant="outline"
                              className="rounded-full border px-2.5 py-1 text-[10px] font-medium"
                              style={{
                                color,
                                borderColor: `${color}55`,
                                backgroundColor: `${color}14`,
                              }}
                            >
                              {FELLOWSHIP_STAGE_LABELS[application.stage]}
                            </Badge>
                          </TableCell>
                          <TableCell className="hidden py-4 text-xs text-slate-600 dark:text-slate-300 md:table-cell">
                            {application.track}
                          </TableCell>
                          <TableCell className="hidden py-4 text-xs text-slate-500 dark:text-slate-400 sm:table-cell">
                            {new Date(application.createdAt).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="pr-6 py-4 text-right">
                            <button
                              type="button"
                              aria-label={`Open ${application.name}`}
                              title={`Open ${application.name}`}
                              onClick={(event) => {
                                event.stopPropagation();
                                select(application);
                              }}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
                            >
                              <ChevronRight className="h-4 w-4" />
                            </button>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>

              <AdminPagination
                currentPage={appPage}
                totalPages={totalAppPages}
                totalItems={filtered.length}
                pageSize={appPageSize}
                onPageChange={setAppPage}
                entityName="applications"
              />
            </div>

            <Card className="h-fit rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111726]/90 shadow-sm dark:shadow-xl dark:shadow-black/20 lg:sticky lg:top-6">
              <CardHeader className="border-b border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-900/40 p-5">
                <SectionHeader
                  icon={UserRound}
                  title={
                    selected ? "Application details" : "Select an application"
                  }
                />
              </CardHeader>
              <CardContent className="p-5">
                {!selected || !draft ? (
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Choose an application to see motivation, commitments and
                    update its stage.
                  </p>
                ) : (
                  <div className="space-y-5">
                    <div>
                      <p className="text-sm font-semibold">{selected.name}</p>
                      <p className="font-mono text-[10px] text-muted-foreground">
                        {selected.reference}
                      </p>
                      <div className="mt-3 space-y-2 text-[11px] text-muted-foreground">
                        <p className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-500/10 text-violet-500">
                            <Mail className="h-3 w-3" />
                          </span>
                          {selected.email}
                        </p>
                        <p className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-500/10 text-violet-500">
                            <Phone className="h-3 w-3" />
                          </span>
                          {selected.phone}
                        </p>
                        <p className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-500/10 text-violet-500">
                            <MapPin className="h-3 w-3" />
                          </span>
                          {selected.city || "—"}
                        </p>
                        <p className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-violet-500/10 text-violet-500">
                            <CalendarDays className="h-3 w-3" />
                          </span>
                          {new Date(selected.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-border/80 bg-muted/40 p-3.5">
                      <FieldLabel>Motivation</FieldLabel>
                      <p className="mt-1 whitespace-pre-wrap text-xs leading-relaxed">
                        {selected.motivation}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      {[
                        ["Full-time", selected.fullTime],
                        ["Vipassana", selected.vipassana],
                        ["Field work", selected.fieldWork],
                        ["Terms accepted", selected.termsAccepted],
                      ].map(([label, value]) => (
                        <Badge
                          key={String(label)}
                          variant="outline"
                          className={cn(
                            "justify-center rounded-full border px-2 py-1.5 text-[10px] font-medium",
                            value
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600"
                              : "border-border/80 text-muted-foreground",
                          )}
                        >
                          {label}: {value ? "yes" : "no"}
                        </Badge>
                      ))}
                    </div>

                    <label className="block">
                      <FieldLabel>Stage</FieldLabel>
                      <Select
                        value={draft.stage}
                        onValueChange={(value) =>
                          setDraft({
                            ...draft,
                            stage: value as FellowshipApplicationStage,
                          })
                        }
                      >
                        <SelectTrigger className="h-9 w-full rounded-xl border-border/80 bg-background/60 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {FELLOWSHIP_APPLICATION_STAGES.map((stage) => (
                            <SelectItem key={stage} value={stage}>
                              {FELLOWSHIP_STAGE_LABELS[stage]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </label>

                    <label className="block">
                      <FieldLabel>Cohort</FieldLabel>
                      <Input
                        value={draft.cohort}
                        onChange={(event) =>
                          setDraft({ ...draft, cohort: event.target.value })
                        }
                        className="rounded-xl border-border/80 bg-background/60"
                      />
                    </label>

                    <label className="block">
                      <FieldLabel>Offer response deadline</FieldLabel>
                      <Input
                        type="datetime-local"
                        value={draft.offerExpiresAt}
                        onChange={(event) =>
                          setDraft({ ...draft, offerExpiresAt: event.target.value })
                        }
                        className="rounded-xl border-border/80 bg-background/60"
                      />
                      <span className="mt-1 block text-[10px] text-muted-foreground">
                        Set when the stage is Offer. Leaving it empty on a new
                        offer defaults to seven days.
                      </span>
                    </label>

                    {draft.stage === "waitlisted" && (
                      <>
                        <label className="block">
                          <FieldLabel>Waitlist position</FieldLabel>
                          <Input
                            type="number"
                            min={1}
                            value={draft.waitlistPosition}
                            onChange={(event) =>
                              setDraft({
                                ...draft,
                                waitlistPosition: event.target.value,
                              })
                            }
                            placeholder="Auto-assigned if empty"
                            className="rounded-xl border-border/80 bg-background/60"
                          />
                        </label>
                        <label className="block">
                          <FieldLabel>Waitlist review by</FieldLabel>
                          <Input
                            type="datetime-local"
                            value={draft.waitlistExpiresAt}
                            onChange={(event) =>
                              setDraft({
                                ...draft,
                                waitlistExpiresAt: event.target.value,
                              })
                            }
                            className="rounded-xl border-border/80 bg-background/60"
                          />
                          <span className="mt-1 block text-[10px] text-muted-foreground">
                            Defaults to 30 days when first waitlisted.
                          </span>
                        </label>
                      </>
                    )}

                    <label className="block">
                      <FieldLabel>Internal notes</FieldLabel>
                      <textarea
                        value={draft.notes}
                        onChange={(event) =>
                          setDraft({ ...draft, notes: event.target.value })
                        }
                        rows={4}
                        className="w-full resize-y rounded-xl border border-border/80 bg-background/60 px-3 py-2 text-xs outline-none transition-colors focus-visible:ring-2 focus-visible:ring-violet-500/30"
                        placeholder="Interview notes, documents requested, follow-up date…"
                      />
                    </label>

                    <Button
                      onClick={() => void save()}
                      disabled={saving}
                      className="w-full rounded-xl bg-violet-600 hover:bg-violet-500"
                    >
                      {saving ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      Save changes
                    </Button>

                    {selected.candidateToken && selected.stage === "offer" && (
                      <a
                        href={`/fellowship/offer/${selected.candidateToken}`}
                        target="_blank"
                        rel="noreferrer"
                        className="block text-center text-[10px] font-medium text-violet-600 hover:underline"
                      >
                        Open candidate offer page
                      </a>
                    )}

                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => void removeApplication()}
                      disabled={saving}
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-full border border-destructive/30 bg-destructive/10">
                        <Trash2 className="h-3.5 w-3.5" />
                      </span>
                      Delete application
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {tab === "interviews" && (
        <div className="mt-5">
          <InterviewsPanel
            applications={applications}
            onApplicationsChanged={() => void load()}
          />
        </div>
      )}

      {tab === "mentors" && (
        <div className="mt-5">
          <MentorsPanel />
        </div>
      )}

      {tab === "onboarding" && (
        <div className="mt-5">
          <OnboardingPanel
            applications={applications}
            onApplicationsChanged={() => void load()}
          />
        </div>
      )}

      {tab === "alumni" && (
        <div className="mt-5">
          <AlumniPanel applications={applications} />
        </div>
      )}

      {tab === "dashboard" && (
        <div className="mt-5">
          <DashboardPanel />
        </div>
      )}

      {tab === "reviews" && (
        <div className="mt-5">
          <ReviewsPanel applications={applications} />
        </div>
      )}

      {tab === "fellowship" && (
        <div className="mt-5">
          <DeliveryPanel applications={applications} />
        </div>
      )}

      {tab === "cases" && (
        <div className="mt-5">
          <CasesPanel applications={applications} />
        </div>
      )}

      {tab === "lead-inbox" && (
        <div className="mt-5">
          <LeadInbox service="fellow" title="Fellowship lead inbox" />
        </div>
      )}

      {tab === "projects" && (
        <div className="mt-5">
          <ServiceProjectsPanel service="fellowship" />
        </div>
      )}

      {tab === "certificates" && (
        <div className="mt-5">
          <ServiceCertificatesPanel service="fellowship" />
        </div>
      )}
    </AdminShell>
  );
}
