"use client";

import {
  AlertTriangle,
  BarChart3,
  BrainCircuit,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  FileBarChart2,
  Loader2,
  MonitorPlay,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type FormEvent, type SelectHTMLAttributes } from "react";

import {
  AdminKpiRow,
  AdminShell,
  type AdminKpiItem,
  type AdminNavGroup,
} from "@/components/admin/shared";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/lib/auth-context";
import { ADMIN_SERVICES_GROUP } from "@/lib/admin-nav";

type CareerTab = "overview" | "jobs" | "candidates" | "assessments" | "exams" | "ranking" | "interviews" | "reports";
type AnyRow = Record<string, any>;

const CAREER_WORKSPACE: AdminNavGroup = {
  label: "Career workspace",
  items: [
    { key: "overview", label: "Overview", icon: BarChart3 },
    { key: "jobs", label: "Jobs", icon: BriefcaseBusiness },
    { key: "candidates", label: "Candidates", icon: Users },
    { key: "assessments", label: "Assessments", icon: BrainCircuit },
    { key: "exams", label: "Exam operations", icon: MonitorPlay },
    { key: "ranking", label: "Ranking", icon: ClipboardList },
    { key: "interviews", label: "Interviews & offers", icon: CalendarDays },
    { key: "reports", label: "Reports & settings", icon: FileBarChart2 },
  ],
};

const TAB_COPY: Record<CareerTab, { title: string; subtitle: string }> = {
  overview: { title: "Career & hiring", subtitle: "Recruitment operations across jobs, candidates, assessments, interviews, and offers." },
  jobs: { title: "Jobs", subtitle: "Create openings, update requisitions, and manage their publishing status." },
  candidates: { title: "Candidates", subtitle: "Review applications and move candidates into the assessment stage." },
  assessments: { title: "Assessments", subtitle: "Generate AI assessment sets, review questions, and publish approved sets." },
  exams: { title: "Exam operations", subtitle: "Monitor active candidate sessions and review proctoring alerts." },
  ranking: { title: "Candidate ranking", subtitle: "Review completed assessments and shortlist candidates for interviews." },
  interviews: { title: "Interviews & offers", subtitle: "Review interview panels and release approved offer letters." },
  reports: { title: "Reports & settings", subtitle: "Review hiring metrics and manage assessment governance settings." },
};

const STAGE_OPTIONS = [
  ["all", "All stages"],
  ["applied", "Applied"],
  ["under_review", "Under review"],
  ["assessment_ready", "Assessment ready"],
  ["test_completed", "Test completed"],
  ["shortlisted", "Shortlisted"],
  ["technical_interview", "Technical interview"],
  ["hr_pending", "HR pending"],
  ["offer_issued", "Offer issued"],
];

async function careerRequest<T = AnyRow>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api/career/${path.replace(/^\//, "")}`, {
    credentials: "include",
    cache: "no-store",
    ...init,
    headers: {
      Accept: "application/json",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : undefined;
  if (!response.ok) {
    const message = data && typeof data.message === "string" ? data.message : `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data as T;
}

const jsonBody = (value: unknown) => JSON.stringify(value);
const statusTone = (status: string): string => {
  const value = status.toLowerCase();
  if (value.includes("active") || value.includes("accepted") || value.includes("approved") || value.includes("clean")) {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
  }
  if (value.includes("draft") || value.includes("pending") || value.includes("review") || value.includes("flag")) {
    return "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300";
  }
  return "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300";
};

function StateBadge({ children }: { children: string }) {
  return <Badge variant="outline" className={`rounded-full ${statusTone(children)}`}>{children}</Badge>;
}

function EmptyState({ children }: { children: string }) {
  return <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">{children}</div>;
}

function Select({ className = "", ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={`h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 dark:border-slate-700 dark:bg-[#111726] dark:text-white ${className}`} {...props} />;
}

export function CareerAdminPanel() {
  const { session, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<CareerTab>("overview");
  const [data, setData] = useState<AnyRow | null>(null);
  const [jobs, setJobs] = useState<AnyRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [stage, setStage] = useState("all");
  const [jobFilter, setJobFilter] = useState("");
  const [jobQuery, setJobQuery] = useState("");
  const [jobStatus, setJobStatus] = useState("all");
  const [selectedCandidates, setSelectedCandidates] = useState<string[]>([]);
  const [selectedCandidateId, setSelectedCandidateId] = useState("");
  const [assessmentId, setAssessmentId] = useState("");
  const [assessmentDetail, setAssessmentDetail] = useState<AnyRow | null>(null);
  const [difficulty, setDifficulty] = useState("Senior / Principal (L6+)");
  const [jobFormOpen, setJobFormOpen] = useState(false);
  const [jobForm, setJobForm] = useState({ title: "", category: "Software Development", location: "", salary: "", status: "active" });
  const [strictTabLock, setStrictTabLock] = useState(true);
  const [autoCalibration, setAutoCalibration] = useState(true);
  const [interviewForm, setInterviewForm] = useState({
    applicationId: "",
    round: "Instant Technical Interview",
    interviewerName: "Kavi Interview Panel",
    interviewerEmail: "",
  });

  const load = useCallback(async (selectedTab: CareerTab = tab) => {
    setLoading(true);
    setError("");
    try {
      if (selectedTab === "overview") {
        setData(await careerRequest("admin/dashboard"));
      } else if (selectedTab === "jobs") {
        const result = await careerRequest<{ jobs?: AnyRow[] }>("admin/jobs");
        setData(result);
        setJobs(result.jobs ?? []);
      } else if (selectedTab === "candidates") {
        const params = new URLSearchParams();
        if (query.trim()) params.set("search", query.trim());
        if (stage !== "all") params.set("stage", stage);
        if (jobFilter) params.set("jobId", jobFilter);
        const queryString = params.toString();
        const suffix = queryString ? `?${queryString}` : "";
        const [result, jobResult] = await Promise.all([
          careerRequest(`admin/candidates${suffix}`),
          careerRequest<{ jobs?: AnyRow[] }>("admin/jobs"),
        ]);
        setData(result);
        setJobs(jobResult.jobs ?? []);
        setSelectedCandidates([]);
        setSelectedCandidateId((current) => result.candidates?.some((row: AnyRow) => row.id === current) ? current : result.candidates?.[0]?.id ?? "");
      } else if (selectedTab === "assessments") {
        const [result, jobResult] = await Promise.all([
          careerRequest("admin/assessments"),
          careerRequest<{ jobs?: AnyRow[] }>("admin/jobs"),
        ]);
        setData(result);
        setJobs(jobResult.jobs ?? []);
      } else if (selectedTab === "exams") {
        setData(await careerRequest("admin/exams/live"));
      } else if (selectedTab === "ranking") {
        const suffix = jobFilter ? `?jobId=${encodeURIComponent(jobFilter)}` : "";
        const [result, jobResult] = await Promise.all([
          careerRequest(`admin/ranking${suffix}`),
          careerRequest<{ jobs?: AnyRow[] }>("admin/jobs"),
        ]);
        setData(result);
        setJobs(jobResult.jobs ?? []);
      } else if (selectedTab === "interviews") {
        setData(await careerRequest("admin/interviews"));
      } else {
        const result = await careerRequest("admin/reports");
        setData(result);
        setStrictTabLock(result.governance?.strictTabLock ?? true);
        setAutoCalibration(result.governance?.autoCalibration ?? true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load Career data");
    } finally {
      setLoading(false);
    }
  }, [jobFilter, query, stage, tab]);

  useEffect(() => {
    if (session) void load(tab);
  }, [load, session, tab]);

  useEffect(() => {
    if (!session || tab !== "exams") return;
    const timer = window.setInterval(() => void load("exams"), 15_000);
    return () => window.clearInterval(timer);
  }, [load, session, tab]);

  const run = async (path: string, method: string, body?: unknown, success?: string): Promise<boolean> => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await careerRequest(path, { method, ...(body === undefined ? {} : { body: jsonBody(body) }) });
      if (success) setNotice(success);
      await load(tab);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete the request");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const createJob = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const saved = await run("admin/jobs", "POST", jobForm, "Job created.");
    if (!saved) return;
    setJobForm({ title: "", category: "Software Development", location: "", salary: "", status: "active" });
    setJobFormOpen(false);
  };

  const scheduleInstantInterview = async () => {
    const list = data?.candidates ?? [];
    const applicationId = interviewForm.applicationId || list[0]?.applicationId || list[0]?.id || "";
    if (!applicationId) {
      setError("No candidate applications available to interview.");
      return;
    }
    const interviewerEmail = interviewForm.interviewerEmail.trim() || session?.user?.email || "";
    if (!interviewerEmail) {
      setError("Interviewer email is required.");
      return;
    }
    const round = interviewForm.round.trim() || "Instant Technical Interview";
    const saved = await run(
      "admin/interviews",
      "POST",
      {
        applicationId,
        round,
        title: round,
        interviewerName: interviewForm.interviewerName.trim() || "Kavi Interview Panel",
        interviewerEmail,
        scheduledAt: new Date().toISOString(),
        durationMinutes: 30,
      },
      "Instant interview scheduled — the candidate sees the Join Video Room link now.",
    );
    if (saved) setInterviewForm((prev) => ({ ...prev, applicationId: "" }));
  };

  const loadAssessment = async (id: string) => {
    setAssessmentId(id);
    setAssessmentDetail(null);
    try {
      setAssessmentDetail(await careerRequest(`admin/assessments/${encodeURIComponent(id)}`));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load assessment questions");
    }
  };

  const dashboardMetrics = data?.metrics ?? {};
  const candidates = data?.candidates ?? [];
  const assessments = data?.assessments ?? [];
  const liveRows = data?.rows ?? [];
  const rankingRows = data?.rows ?? [];
  const interviewPanels = data?.panels ?? [];
  const interviewCandidates = data?.candidates ?? [];
  const offers = data?.offers ?? [];
  const filteredJobs = (data?.jobs ?? []).filter((job: AnyRow) => {
    const search = jobQuery.trim().toLowerCase();
    if (search && !`${job.title} ${job.id} ${job.category}`.toLowerCase().includes(search)) return false;
    if (jobStatus !== "all" && job.status !== jobStatus) return false;
    return true;
  });
  const selectedCandidate = candidates.find((candidate: AnyRow) => candidate.id === selectedCandidateId) ?? candidates[0] ?? null;

  const kpis: AdminKpiItem[] = useMemo(() => {
    if (tab === "overview") return [
      { label: "Active jobs", value: dashboardMetrics.activeRequisitions ?? 0, icon: BriefcaseBusiness, color: "purple", note: "Published requisitions" },
      { label: "Candidates", value: dashboardMetrics.totalCandidates ?? 0, icon: Users, color: "blue", note: "Applications received" },
      { label: "Live exams", value: dashboardMetrics.liveAssessments ?? 0, icon: BrainCircuit, color: "amber", note: `${dashboardMetrics.integrityFlags ?? 0} integrity flags` },
      { label: "Offers accepted", value: dashboardMetrics.offersAccepted ?? 0, icon: CheckCircle2, color: "emerald", note: `${dashboardMetrics.acceptanceRate ?? 0}% acceptance` },
    ];
    if (tab === "candidates") return [
      { label: "Applications shown", value: candidates.length, icon: Users, color: "blue" },
      { label: "Assessment ready", value: candidates.filter((row: AnyRow) => row.stageCode === "assessment_ready").length, icon: BrainCircuit, color: "amber" },
      { label: "Shortlisted", value: candidates.filter((row: AnyRow) => row.stageCode === "shortlisted").length, icon: CheckCircle2, color: "emerald" },
    ];
    if (tab === "exams") return [
      { label: "Active sessions", value: data?.summary?.active ?? liveRows.length, icon: MonitorPlay, color: "blue" },
      { label: "Clean sessions", value: data?.summary?.clean ?? 0, icon: ShieldCheck, color: "emerald" },
      { label: "Need review", value: data?.summary?.warnings ?? 0, icon: AlertTriangle, color: "amber" },
    ];
    if (tab === "assessments") return [
      { label: "Assessment sets", value: assessments.length, icon: BrainCircuit, color: "purple" },
      { label: "Pending questions", value: assessments.reduce((sum: number, item: AnyRow) => sum + (item.pendingCount ?? 0), 0), icon: Sparkles, color: "amber" },
      { label: "Published", value: assessments.filter((item: AnyRow) => item.status === "published").length, icon: CheckCircle2, color: "emerald" },
    ];
    return [];
  }, [assessments, candidates, dashboardMetrics, data?.summary, liveRows.length, tab]);

  const workspaceGroups = useMemo<AdminNavGroup[]>(() => [CAREER_WORKSPACE, ADMIN_SERVICES_GROUP], []);

  if (authLoading) {
    return <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-600 dark:bg-[#090E17] dark:text-slate-300"><Loader2 className="h-6 w-6 animate-spin" /></div>;
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 dark:bg-[#090E17]">
        <Card className="w-full max-w-md border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]">
          <CardHeader><CardTitle>Career &amp; hiring admin</CardTitle><CardDescription>Sign in with an authorised Kavi admin account to continue.</CardDescription></CardHeader>
          <CardContent><Link className="text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400" href="/login?next=/admin/career">Sign in to continue</Link></CardContent>
        </Card>
      </div>
    );
  }

  return (
    <AdminShell
      title="Career & hiring"
      subtitle={TAB_COPY[tab].subtitle}
      breadcrumb={`Services > Career & hiring > ${TAB_COPY[tab].title}`}
      headerIcon={BriefcaseBusiness}
      groups={workspaceGroups}
      activeKey={tab}
      activeServiceKey="service-career"
      requiredPermission="service.career"
      onNavigate={(key) => { setError(""); setNotice(""); setTab(key as CareerTab); }}
      liveHref="/career"
      notice={notice}
      error={error}
      kpiStrip={kpis.length > 0 ? <AdminKpiRow items={kpis} /> : undefined}
      actions={<Button type="button" variant="outline" onClick={() => void load(tab)} disabled={loading || busy}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />Refresh</Button>}
    >
      {loading && !data ? (
        <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400"><Loader2 className="h-4 w-4 animate-spin" />Loading Career data…</div>
      ) : (
        <div className="space-y-5">
          {tab === "overview" && (
            <>
              <Card className="overflow-hidden rounded-2xl border-slate-800 bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#312e81] text-white">
                <CardContent className="flex flex-col justify-between gap-5 p-6 md:flex-row md:items-center md:p-8">
                  <div><p className="text-xs font-semibold uppercase tracking-wider text-indigo-200">Recruitment operations</p><h2 className="mt-2 text-2xl font-bold">Hiring pipeline overview</h2><p className="mt-2 max-w-2xl text-sm text-slate-300">Track job openings, assessment activity, interview stages, and offer outcomes from the Kavi admin workspace.</p></div>
                  <div className="flex gap-2"><Button onClick={() => { setJobFormOpen(true); setTab("jobs"); }}><BriefcaseBusiness className="mr-2 h-4 w-4" />Create job</Button><Button variant="outline" className="border-white/25 bg-white/10 text-white hover:bg-white/20" onClick={() => setTab("candidates")}><Users className="mr-2 h-4 w-4" />Review candidates</Button></div>
                </CardContent>
              </Card>
              <div className="grid gap-5 lg:grid-cols-2">
                <Card className="rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]">
                  <CardHeader><CardTitle className="text-base">Hiring funnel</CardTitle><CardDescription>Candidate counts across key recruitment stages.</CardDescription></CardHeader>
                  <CardContent className="space-y-4">{(data?.funnel ?? []).map((item: AnyRow) => <div key={item.label}><div className="mb-1 flex justify-between text-sm"><span>{item.label}</span><span className="tabular-nums text-slate-500">{item.value} · {item.pct}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className="h-full rounded-full bg-indigo-600" style={{ width: `${Math.max(0, Math.min(100, Number(item.pct) || 0))}%` }} /></div></div>)}</CardContent>
                </Card>
                <Card className="rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]">
                  <CardHeader><CardTitle className="text-base">Active requisitions</CardTitle><CardDescription>Recent openings with their current pipeline status.</CardDescription></CardHeader>
                  <CardContent className="space-y-3">{(data?.requisitions ?? []).map((job: AnyRow) => <div key={job.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3 dark:border-slate-800"><div className="min-w-0"><p className="truncate text-sm font-semibold">{job.title}</p><p className="mt-1 truncate text-xs text-slate-500">{job.location} · {job.applicants} applicants</p></div><StateBadge>{job.stage}</StateBadge></div>)}{!data?.requisitions?.length && <EmptyState>No active jobs yet.</EmptyState>}</CardContent>
                </Card>
              </div>
              <Card className="rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]"><CardHeader><CardTitle className="text-base">Priority actions</CardTitle><CardDescription>Open the relevant workspace to continue hiring operations.</CardDescription></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2">{(data?.priorityQueue ?? []).map((item: AnyRow, index: number) => { const icons = [BarChart3, AlertTriangle, CheckCircle2, BrainCircuit]; const Icon = icons[index % icons.length]; const key: CareerTab = index === 0 ? "ranking" : index === 1 ? "exams" : index === 2 ? "interviews" : "assessments"; return <button key={item.title} type="button" onClick={() => setTab(key)} className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 text-left transition-colors hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-900"><Icon className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" /><span><span className="block text-sm font-semibold">{item.title}</span><span className="mt-1 block text-xs text-slate-500">{item.detail}</span></span></button>; })}</CardContent></Card>
            </>
          )}

          {tab === "jobs" && (
            <>
              <Card className="rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]">
                <CardHeader className="flex flex-row items-center justify-between gap-3"><div><CardTitle className="text-base">Job requisitions</CardTitle><CardDescription>Create and manage published roles.</CardDescription></div><Button onClick={() => setJobFormOpen((value) => !value)}>{jobFormOpen ? "Cancel" : "Create job"}</Button></CardHeader>
                {jobFormOpen && <CardContent><form onSubmit={createJob} className="grid gap-3 rounded-xl border border-slate-200 p-4 md:grid-cols-2 dark:border-slate-800"><div><Label htmlFor="career-job-title">Job title</Label><Input id="career-job-title" required value={jobForm.title} onChange={(event) => setJobForm({ ...jobForm, title: event.target.value })} /></div><div><Label htmlFor="career-job-category">Category</Label><Input id="career-job-category" value={jobForm.category} onChange={(event) => setJobForm({ ...jobForm, category: event.target.value })} /></div><div><Label htmlFor="career-job-location">Location</Label><Input id="career-job-location" value={jobForm.location} onChange={(event) => setJobForm({ ...jobForm, location: event.target.value })} /></div><div><Label htmlFor="career-job-salary">Salary band</Label><Input id="career-job-salary" value={jobForm.salary} onChange={(event) => setJobForm({ ...jobForm, salary: event.target.value })} /></div><div className="md:col-span-2"><Button disabled={busy}>{busy ? "Saving…" : "Save requisition"}</Button></div></form></CardContent>}
                <CardContent className="grid gap-3 md:grid-cols-[1fr_220px]"><div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input className="pl-9" value={jobQuery} onChange={(event) => setJobQuery(event.target.value)} placeholder="Search title, ID, or category" /></div><Select value={jobStatus} onChange={(event) => setJobStatus(event.target.value)} aria-label="Job status"><option value="all">All statuses</option><option value="active">Active</option><option value="draft">Draft</option><option value="closed">Closed</option></Select></CardContent>
                <CardContent className="overflow-x-auto"><table className="w-full min-w-[780px] text-left text-sm"><thead><tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800"><th className="px-3 py-3">Role</th><th className="px-3 py-3">Category</th><th className="px-3 py-3">Location</th><th className="px-3 py-3">Salary</th><th className="px-3 py-3">Applicants</th><th className="px-3 py-3">Status</th><th className="px-3 py-3 text-right">Action</th></tr></thead><tbody>{filteredJobs.map((job: AnyRow) => <tr key={job.id} className="border-b border-slate-100 dark:border-slate-800/70"><td className="px-3 py-3"><p className="font-semibold">{job.title}</p><p className="mt-1 font-mono text-[11px] text-slate-500">{job.id}</p></td><td className="px-3 py-3">{job.category}</td><td className="px-3 py-3">{job.location}</td><td className="px-3 py-3">{job.salary}</td><td className="px-3 py-3">{job.applicants ?? 0}</td><td className="px-3 py-3"><StateBadge>{job.status}</StateBadge></td><td className="px-3 py-3 text-right"><Button size="sm" variant="outline" disabled={busy} onClick={() => void run(`admin/jobs/${encodeURIComponent(job.id)}`, "PATCH", { status: job.status === "active" ? "closed" : "active" }, job.status === "active" ? "Job closed." : "Job published.")}>{job.status === "active" ? "Close" : "Publish"}</Button></td></tr>)}{!filteredJobs.length && <tr><td colSpan={7}><EmptyState>No job requisitions found.</EmptyState></td></tr>}</tbody></table></CardContent>
              </Card>
            </>
          )}

          {tab === "candidates" && (
            <>
              <Card className="rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]"><CardContent className="flex flex-col gap-3 p-4 md:flex-row"><form className="flex min-w-0 flex-1 gap-2" onSubmit={(event) => { event.preventDefault(); void load("candidates"); }}><div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input className="pl-9" placeholder="Search name, email, application" value={query} onChange={(event) => setQuery(event.target.value)} /></div><Button variant="outline">Search</Button></form><Select value={stage} onChange={(event) => setStage(event.target.value)} aria-label="Candidate stage">{STAGE_OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select><Select value={jobFilter} onChange={(event) => setJobFilter(event.target.value)} aria-label="Job filter"><option value="">All jobs</option>{(data?.requisitions ?? []).map((job: AnyRow) => <option key={job.id} value={job.id}>{job.title}</option>)}</Select><Button disabled={!selectedCandidates.length || busy} onClick={() => void run("admin/candidates/invite-exam", "POST", { applicationIds: selectedCandidates }, "Selected candidates invited to assessment.")}>Invite selected ({selectedCandidates.length})</Button></CardContent></Card>
              <Card className="overflow-hidden rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]"><div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead><tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800"><th className="px-4 py-3">Select</th><th className="px-4 py-3">Candidate</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Match</th><th className="px-4 py-3">Assessment</th><th className="px-4 py-3">Stage</th><th className="px-4 py-3">Applied</th></tr></thead><tbody>{candidates.map((candidate: AnyRow) => <tr key={candidate.id} onClick={() => setSelectedCandidateId(candidate.id)} className={`cursor-pointer border-b border-slate-100 dark:border-slate-800/70 ${candidate.id === selectedCandidate?.id ? "bg-indigo-50/70 dark:bg-indigo-500/10" : ""}`}><td className="px-4 py-3"><input type="checkbox" checked={selectedCandidates.includes(candidate.id)} onChange={(event) => setSelectedCandidates((current) => event.target.checked ? [...current, candidate.id] : current.filter((id) => id !== candidate.id))} aria-label={`Select ${candidate.name}`} /></td><td className="px-4 py-3"><p className="font-semibold">{candidate.name}</p><p className="mt-1 text-xs text-slate-500">{candidate.email}</p></td><td className="px-4 py-3">{candidate.role}</td><td className="px-4 py-3">{candidate.match}</td><td className="px-4 py-3">{candidate.exam}</td><td className="px-4 py-3"><StateBadge>{candidate.stage}</StateBadge></td><td className="px-4 py-3 text-xs text-slate-500">{new Date(candidate.createdAt).toLocaleDateString("en-IN")}</td></tr>)}{!candidates.length && <tr><td colSpan={7}><EmptyState>No candidate applications match these filters.</EmptyState></td></tr>}</tbody></table></div></Card>
              {selectedCandidate && <Card className="rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]"><CardHeader><CardTitle className="text-base">Candidate profile</CardTitle><CardDescription>Application {selectedCandidate.id}</CardDescription></CardHeader><CardContent className="grid gap-4 md:grid-cols-2"><div><p className="text-lg font-semibold">{selectedCandidate.name}</p><p className="mt-1 text-sm text-slate-500">{selectedCandidate.email} · {selectedCandidate.phone || "No phone"}</p><p className="mt-1 text-sm text-slate-500">{selectedCandidate.role} · {selectedCandidate.location || "Location not provided"}</p><p className="mt-1 text-sm text-slate-500">{selectedCandidate.experience}</p></div><div className="grid grid-cols-2 gap-3"><div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"><p className="text-xs text-slate-500">AI match</p><p className="mt-1 text-xl font-bold">{selectedCandidate.match}</p></div><div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"><p className="text-xs text-slate-500">Exam percentile</p><p className="mt-1 text-xl font-bold">{selectedCandidate.percentile}</p></div></div><div className="md:col-span-2"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Skills</p><div className="mt-2 flex flex-wrap gap-2">{(selectedCandidate.skills ?? []).map((skill: string) => <StateBadge key={skill}>{skill}</StateBadge>)}</div></div><div className="flex gap-2 md:col-span-2"><Button variant="outline" onClick={() => setTab("ranking")}>Open ranking</Button><Button variant="outline" onClick={() => setTab("interviews")}>Interviews &amp; offers</Button></div></CardContent></Card>}
            </>
          )}

          {tab === "assessments" && (
            <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(320px,0.85fr)]">
              <Card className="rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]"><CardHeader><CardTitle className="text-base">Assessment sets</CardTitle><CardDescription>Generate or publish job assessments.</CardDescription></CardHeader><CardContent className="space-y-3"><form className="grid gap-2 sm:grid-cols-3" onSubmit={(event) => { event.preventDefault(); void run("admin/assessments/generate", "POST", { jobId: jobFilter || undefined, assessmentId: assessmentId || undefined, difficulty }, "Assessment generated."); }}><Select value={jobFilter} onChange={(event) => setJobFilter(event.target.value)} aria-label="Job for assessment"><option value="">Choose a job (or general set)</option>{jobs.map((job) => <option key={job.id} value={job.id}>{job.title}</option>)}</Select><Select value={difficulty} onChange={(event) => setDifficulty(event.target.value)} aria-label="Assessment difficulty"><option>Senior / Principal (L6+)</option><option>Mid-Level (L4–L5)</option><option>Entry / Graduate (L3)</option></Select><Button disabled={busy}><Sparkles className="mr-2 h-4 w-4" />Generate set</Button></form>{assessments.map((assessment: AnyRow) => <div key={assessment.id} className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800"><div className="min-w-0"><p className="font-semibold">{assessment.name || assessment.title}</p><p className="mt-1 text-xs text-slate-500">{assessment.jobTitle || "General"} · {assessment.totalQuestions} questions · {assessment.durationMinutes} min · {assessment.pendingCount} pending review</p><div className="mt-2"><StateBadge>{assessment.status}</StateBadge></div></div><div className="flex shrink-0 gap-2"><Button size="sm" variant="outline" onClick={() => void loadAssessment(assessment.id)}>Questions</Button>{assessment.status !== "published" && <Button size="sm" disabled={busy} onClick={() => void run(`admin/assessments/${encodeURIComponent(assessment.id)}/publish`, "POST", {}, "Assessment published.")}>Publish</Button>}</div></div>)}{!assessments.length && <EmptyState>No assessment sets created yet.</EmptyState>}</CardContent></Card>
              <Card className="rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]"><CardHeader><CardTitle className="text-base">Question review</CardTitle><CardDescription>{assessmentDetail?.assessment?.name || "Select an assessment to review its questions."}</CardDescription></CardHeader><CardContent className="space-y-3">{assessmentId && !assessmentDetail && <div className="flex items-center gap-2 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Loading questions…</div>}{(assessmentDetail?.questions ?? []).map((question: AnyRow) => <article key={question.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-semibold">Q{question.orderIndex} · {question.type} · {question.category}</p><StateBadge>{question.status}</StateBadge></div><p className="mt-2 text-sm">{question.prompt}</p>{question.status !== "approved" && <div className="mt-3 flex gap-2"><Button size="sm" disabled={busy} onClick={() => void run(`admin/questions/${encodeURIComponent(question.id)}`, "PATCH", { status: "approved" }, "Question approved.").then(() => loadAssessment(assessmentId))}>Approve</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => void run(`admin/questions/${encodeURIComponent(question.id)}/regenerate`, "POST", {}, "Question regenerated.").then(() => loadAssessment(assessmentId))}>Regenerate</Button></div>}</article>)}{assessmentDetail && !(assessmentDetail.questions ?? []).length && <EmptyState>No questions in this assessment.</EmptyState>}</CardContent></Card>
            </div>
          )}

          {tab === "exams" && (
            <div className="space-y-5">
              <Card className="overflow-hidden rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]"><CardHeader><CardTitle className="text-base">Live candidate sessions</CardTitle><CardDescription>Sessions refresh when you use the Refresh button.</CardDescription></CardHeader><CardContent className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-sm"><thead><tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800"><th className="px-3 py-3">Candidate</th><th className="px-3 py-3">Assessment</th><th className="px-3 py-3">Progress</th><th className="px-3 py-3">Time left</th><th className="px-3 py-3">Integrity</th><th className="px-3 py-3 text-right">Action</th></tr></thead><tbody>{liveRows.map((row: AnyRow) => <tr key={row.id} className="border-b border-slate-100 dark:border-slate-800/70"><td className="px-3 py-3"><p className="font-semibold">{row.name}</p><p className="mt-1 font-mono text-[11px] text-slate-500">{row.applicationId}</p></td><td className="px-3 py-3">{row.examSet}</td><td className="px-3 py-3">{row.progress}</td><td className="px-3 py-3 font-mono">{row.time}</td><td className="px-3 py-3"><StateBadge>{row.status}</StateBadge></td><td className="px-3 py-3 text-right">{row.flagged && !row.warned ? <Button size="sm" variant="destructive" disabled={busy} onClick={() => void run(`admin/exams/${encodeURIComponent(row.id)}/warn`, "POST", {}, "Warning sent to candidate.")}>Send warning</Button> : <span className="text-xs text-slate-500">{row.warned ? "Warned" : "No action needed"}</span>}</td></tr>)}{!liveRows.length && <tr><td colSpan={6}><EmptyState>No active exam sessions.</EmptyState></td></tr>}</tbody></table></CardContent></Card>
              <Card className="overflow-hidden rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]"><CardHeader><CardTitle className="text-base">Exam slot schedule</CardTitle><CardDescription>Upcoming and active assessment slots.</CardDescription></CardHeader><CardContent className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead><tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800"><th className="px-3 py-3">Assessment</th><th className="px-3 py-3">Start</th><th className="px-3 py-3">Bookings</th><th className="px-3 py-3">Remaining</th><th className="px-3 py-3">Status</th></tr></thead><tbody>{(data?.slots ?? []).map((slot: AnyRow) => <tr key={slot.id} className="border-b border-slate-100 dark:border-slate-800/70"><td className="px-3 py-3 font-semibold">{slot.examName}</td><td className="px-3 py-3">{slot.dateLabel}</td><td className="px-3 py-3">{slot.bookedCount} / {slot.capacity}</td><td className="px-3 py-3">{slot.remaining}</td><td className="px-3 py-3"><StateBadge>{slot.status}</StateBadge></td></tr>)}{!(data?.slots ?? []).length && <tr><td colSpan={5}><EmptyState>No exam slots scheduled.</EmptyState></td></tr>}</tbody></table></CardContent></Card>
            </div>
          )}

          {tab === "ranking" && (
            <>
              <Card className="rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]"><CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"><div><Label htmlFor="career-ranking-job">Requisition</Label><Select id="career-ranking-job" value={jobFilter} onChange={(event) => { setJobFilter(event.target.value); }}><option value="">All evaluated jobs</option>{(data?.jobs ?? []).map((job: AnyRow) => <option key={job.id} value={job.id}>{job.title}</option>)}</Select><p className="mt-2 text-xs text-slate-500">{data?.evaluatedCount ?? rankingRows.length} assessments evaluated · cutoff {data?.cutoff ?? 80}%</p></div><Button disabled={busy || !rankingRows.length} onClick={() => void run("admin/ranking/shortlist", "POST", { jobId: jobFilter || undefined, count: 12 }, "Top candidates shortlisted.")}>{busy ? "Shortlisting…" : "Shortlist top 12"}</Button></CardContent></Card>
              <Card className="overflow-hidden rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]"><CardContent className="overflow-x-auto p-0"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-800"><th className="px-4 py-3">Rank</th><th className="px-4 py-3">Candidate</th><th className="px-4 py-3">Objective</th><th className="px-4 py-3">Subjective</th><th className="px-4 py-3">Composite</th><th className="px-4 py-3">Integrity</th><th className="px-4 py-3">Decision</th></tr></thead><tbody>{rankingRows.map((row: AnyRow) => <tr key={row.applicationId} className="border-b border-slate-100 dark:border-slate-800/70"><td className="px-4 py-3 font-mono text-indigo-600">{row.rank}</td><td className="px-4 py-3"><p className="font-semibold">{row.name}</p><p className="mt-1 font-mono text-[11px] text-slate-500">{row.id}</p></td><td className="px-4 py-3">{row.objective}</td><td className="px-4 py-3">{row.subjective}</td><td className="px-4 py-3 font-semibold">{row.composite}</td><td className="px-4 py-3">{row.integrity}</td><td className="px-4 py-3"><StateBadge>{row.decision}</StateBadge></td></tr>)}{!rankingRows.length && <tr><td colSpan={7}><EmptyState>No completed assessments to rank.</EmptyState></td></tr>}</tbody></table></CardContent></Card>
            </>
          )}

          {tab === "interviews" && (
            <>
            <Card className="mb-5 rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]">
              <CardHeader>
                <CardTitle className="text-base">Instant interview</CardTitle>
                <CardDescription>Schedule a 30-minute video interview starting now with a ready Jitsi room.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-2">
                <div>
                  <Label htmlFor="instant-interview-app">Candidate application</Label>
                  <Select
                    id="instant-interview-app"
                    value={interviewForm.applicationId || interviewCandidates[0]?.applicationId || ""}
                    onChange={(event) => setInterviewForm((prev) => ({ ...prev, applicationId: event.target.value }))}
                  >
                    {interviewCandidates.map((candidate: AnyRow) => (
                      <option key={candidate.applicationId} value={candidate.applicationId}>
                        {candidate.name} · {candidate.jobTitle} · {candidate.stageLabel ?? candidate.stage}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="instant-interview-round">Round</Label>
                  <Input
                    id="instant-interview-round"
                    value={interviewForm.round}
                    onChange={(event) => setInterviewForm((prev) => ({ ...prev, round: event.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="instant-interview-name">Interviewer name</Label>
                  <Input
                    id="instant-interview-name"
                    value={interviewForm.interviewerName}
                    onChange={(event) => setInterviewForm((prev) => ({ ...prev, interviewerName: event.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="instant-interview-email">Interviewer email</Label>
                  <Input
                    id="instant-interview-email"
                    type="email"
                    value={interviewForm.interviewerEmail}
                    placeholder={session?.user?.email ?? "panelist@kavisolutions.in"}
                    onChange={(event) => setInterviewForm((prev) => ({ ...prev, interviewerEmail: event.target.value }))}
                  />
                </div>
                <div className="flex items-center justify-between gap-3 md:col-span-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Candidate gets the Join Video Room link immediately; their application moves to Technical Interview.</p>
                  <Button type="button" disabled={busy || !interviewCandidates.length} onClick={() => void scheduleInstantInterview()}>
                    {busy ? "Scheduling…" : "Schedule Instant Interview"}
                  </Button>
                </div>
              </CardContent>
            </Card>
            <div className="grid gap-5 xl:grid-cols-2"><Card className="rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]"><CardHeader><CardTitle className="text-base">Interview panels</CardTitle><CardDescription>Scheduled technical and HR interviews.</CardDescription></CardHeader><CardContent className="space-y-3">{interviewPanels.map((panel: AnyRow) => <article key={panel.id} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold">{panel.candidateName} · {panel.round}</p><p className="mt-1 text-xs text-slate-500">{panel.interviewerName} · {panel.dateTime}</p></div><StateBadge>{panel.status}</StateBadge></div></article>)}{!interviewPanels.length && <EmptyState>No interviews scheduled.</EmptyState>}</CardContent></Card><Card className="rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]"><CardHeader><CardTitle className="text-base">Offer queue</CardTitle><CardDescription>Release draft offers after approval.</CardDescription></CardHeader><CardContent className="space-y-3">{offers.map((offer: AnyRow) => <article key={offer.applicationId} className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"><div className="flex items-start justify-between gap-3"><div><p className="text-sm font-semibold">{offer.name} · {offer.jobTitle}</p><p className="mt-1 text-xs text-slate-500">{offer.ctc} · {offer.location}</p></div><StateBadge>{offer.status}</StateBadge></div>{offer.offerId && !offer.released ? <div className="mt-3 flex justify-end"><Button size="sm" disabled={busy} onClick={() => void run(`admin/offers/${encodeURIComponent(offer.offerId)}/release`, "POST", {}, "Offer released.")}>Approve &amp; release</Button></div> : !offer.offerId ? <div className="mt-3 flex justify-end"><Link className={buttonVariants({ size: "sm", variant: "outline" })} href={`/career/hr/offers?applicationId=${encodeURIComponent(offer.applicationId)}`}>Generate offer</Link></div> : null}</article>)}{!offers.length && <EmptyState>No offers waiting for release.</EmptyState>}</CardContent></Card></div>
            </>
          )}

          {tab === "reports" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[
                ["Applications", data?.metrics?.totalApplications ?? 0], ["Active jobs", data?.metrics?.activeJobs ?? 0], ["Offer acceptance", `${data?.metrics?.offerAcceptanceRate ?? 0}%`], ["AI / human correlation", `${data?.metrics?.aiHumanCorrelation ?? 0}%`],
              ].map(([label, value]) => <Card key={label} className="rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]"><CardContent className="p-5"><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold">{value}</p></CardContent></Card>)}</div>
              <Card className="rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]"><CardHeader><CardTitle className="text-base">Assessment governance</CardTitle><CardDescription>Apply these controls to newly launched exam slots.</CardDescription></CardHeader><CardContent className="space-y-4">{[["strict", "Strict tab-switch and clipboard lock", "Flag candidate sessions after repeated focus-loss events."], ["calibration", "AI subjective auto-calibration", "Require human sign-off for scores close to the cutoff."]].map(([key, label, description]) => <label key={key} className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-200 p-4 dark:border-slate-800"><span><span className="block text-sm font-semibold">{label}</span><span className="mt-1 block text-xs text-slate-500">{description}</span></span><input type="checkbox" checked={key === "strict" ? strictTabLock : autoCalibration} onChange={(event) => key === "strict" ? setStrictTabLock(event.target.checked) : setAutoCalibration(event.target.checked)} /></label>)}<div className="flex justify-end"><Button disabled={busy} onClick={() => void run("admin/settings", "PUT", { strictTabLock, autoCalibration }, "Career settings saved.")}>{busy ? "Saving…" : "Save settings"}</Button></div></CardContent></Card>
            </>
          )}
        </div>
      )}
    </AdminShell>
  );
}
