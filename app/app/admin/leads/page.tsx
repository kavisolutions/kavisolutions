"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowUpRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  GraduationCap,
  Inbox,
  Landmark,
  LayoutDashboard,
  Loader2,
  Mail,
  Moon,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sprout,
  Sun,
  Target,
  Trash2,
  TrendingUp,
  UserRound,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import {
  AdminShell,
  AdminKpiRow,
  AdminToolbar,
  AdminPagination,
  type AdminKpiItem,
} from "@/components/admin/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ADMIN_NAV_GROUPS } from "@/lib/admin-nav";
import { apiErrorMessage } from "@/lib/api-error";
import { useAuth } from "@/lib/auth-context";
import {
  isLeadService,
  LEAD_SERVICE_BLURBS,
  LEAD_SERVICE_LABELS,
  LEAD_SERVICES,
  LEAD_STATUS_LABELS,
  LEAD_STATUS_TONES,
  type Lead,
  type LeadListResponse,
  type LeadService,
  type LeadStatus,
} from "@/lib/leads";
import { cn } from "@/lib/utils";

type ServiceFilter = LeadService | "all";
type StatusFilter = LeadStatus | "all";

const withCookies = (extra: RequestInit = {}): RequestInit => ({
  credentials: "include",
  ...extra,
});

function SectionLabel({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-violet-600 dark:text-violet-300",
        className,
      )}
    >
      <span className="h-3.5 w-1 rounded-full bg-gradient-to-b from-violet-500 to-indigo-500" />
      {children}
    </span>
  );
}

const SERVICE_ICONS: Record<LeadService, LucideIcon> = {
  survey: BarChart3,
  fellow: GraduationCap,
  financial: Wallet,
  government: Landmark,
  farms: Sprout,
  gurukulam: BookOpen,
  contact: Mail,
};

const SERVICE_TABS: { key: ServiceFilter; label: string; icon: LucideIcon }[] = [
  { key: "all", label: "All leads", icon: LayoutDashboard },
  ...LEAD_SERVICES.map((key) => ({
    key,
    label: LEAD_SERVICE_LABELS[key],
    icon: SERVICE_ICONS[key],
  })),
];

const STATUS_OPTIONS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All statuses" },
  ...(["new", "contacted", "qualified", "won", "lost"] as const).map((key) => ({
    key,
    label: LEAD_STATUS_LABELS[key],
  })),
];

const formatDate = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

const buildQuery = (service: ServiceFilter, status: StatusFilter, search: string): string => {
  const params = new URLSearchParams();
  if (service !== "all") params.set("service", service);
  if (status !== "all") params.set("status", status);
  const trimmed = search.trim();
  if (trimmed) params.set("search", trimmed);
  const query = params.toString();
  return query ? `?${query}` : "";
};

export default function LeadsAdminPage() {
  const { session, loading: authLoading } = useAuth();

  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "dark";
    const stored =
      window.localStorage.getItem("kavi-theme") ||
      window.localStorage.getItem("kavi-admin-theme");
    return stored === "light" ? "light" : "dark";
  });
  const [service, setService] = useState<ServiceFilter>(() => {
    if (typeof window === "undefined") return "all";
    const value = new URLSearchParams(window.location.search).get("service");
    return isLeadService(value) ? value : "all";
  });
  const [status, setStatus] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [counts, setCounts] = useState({
    total: 0,
    byService: {} as Record<string, number>,
    byStatus: {} as Record<string, number>,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ status: LeadStatus; notes: string }>({
    status: "new",
    notes: "",
  });

  useEffect(() => {
    window.localStorage.setItem("kavi-theme", theme);
    window.localStorage.setItem("kavi-admin-theme", theme);
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`/api/leads${buildQuery(service, status, query)}`, withCookies());
      if (response.status === 401 || response.status === 403) {
        setForbidden(true);
        return;
      }
      if (!response.ok) throw new Error("Could not load leads");

      const data = (await response.json()) as LeadListResponse;
      setLeads(data.leads ?? []);
      setCounts(
        data.counts ?? {
          total: 0,
          byService: {},
          byStatus: {},
        },
      );
      setForbidden(false);
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setLoading(false);
    }
  }, [service, status, query]);

  useEffect(() => {
    if (authLoading || !session || forbidden) return;
    const timer = window.setTimeout(() => void load(), query.trim() ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [authLoading, session, forbidden, load, query]);

  const selected = useMemo(
    () => leads.find((item) => item.id === selectedId) ?? null,
    [leads, selectedId],
  );

  const changeService = (next: ServiceFilter) => {
    setService(next);
    setSelectedId(null);
    setNotice("");
    const url = new URL(window.location.href);
    if (next === "all") url.searchParams.delete("service");
    else url.searchParams.set("service", next);
    window.history.replaceState(null, "", url);
  };

  const openLead = (lead: Lead) => {
    setSelectedId(lead.id);
    setDraft({ status: lead.status, notes: lead.notes });
    setNotice("");
    setError("");
  };

  const save = async () => {
    if (!selected || saving) return;
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `/api/leads/${selected.id}`,
        withCookies({
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(draft),
        }),
      );
      const data = (await response.json().catch(() => null)) as
        | { lead?: Lead; message?: string }
        | null;
      if (!response.ok || !data?.lead) {
        throw new Error(apiErrorMessage(data, "Could not save the lead."));
      }

      const saved = data.lead;
      setLeads((current) =>
        current.map((item) =>
          item.id === saved.id ? { ...item, status: saved.status, notes: saved.notes } : item,
        ),
      );
      setNotice(`${saved.name}'s lead updated`);
      setSelectedId(null);
      void load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save the lead.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (lead: Lead) => {
    if (!window.confirm(`Delete the lead from ${lead.name}? This cannot be undone.`)) return;
    setSaving(true);
    setError("");

    try {
      const response = await fetch(`/api/leads/${lead.id}`, withCookies({ method: "DELETE" }));
      if (!response.ok) throw new Error("Could not delete the lead");
      setLeads((current) => current.filter((item) => item.id !== lead.id));
      setNotice("Lead deleted");
      setSelectedId(null);
      void load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete the lead.");
    } finally {
      setSaving(false);
    }
  };

  const leadKpiItems: AdminKpiItem[] = useMemo(
    () => [
      {
        label: "Total Leads",
        value: counts.total,
        note: "Across all services",
        icon: Inbox,
        color: "purple",
      },
      {
        label: "New Leads",
        value: counts.byStatus.new ?? 0,
        note: "Awaiting response",
        icon: Clock,
        color: "emerald",
      },
      {
        label: "Qualified",
        value: counts.byStatus.qualified ?? 0,
        note: "Ready for proposal",
        icon: Target,
        color: "amber",
      },
      {
        label: "Converted (Won)",
        value: counts.byStatus.won ?? 0,
        note: "Successful deals",
        icon: TrendingUp,
        color: "cyan",
      },
    ],
    [counts],
  );

  useEffect(() => {
    setPage(1);
  }, [service, status, query]);

  const totalLeadPages = Math.max(1, Math.ceil(leads.length / pageSize));
  const paginatedLeads = useMemo(() => {
    const start = (page - 1) * pageSize;
    return leads.slice(start, start + pageSize);
  }, [leads, page, pageSize]);

  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </main>
    );
  }

  if (!session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
        <Card className="w-full max-w-md rounded-2xl p-8 text-center shadow-sm">
          <ShieldCheck className="mx-auto h-9 w-9 text-primary" />
          <CardTitle className="mt-4 text-lg">Private workspace</CardTitle>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in with an administrator account to view leads.
          </p>
          <Link
            href="/login?next=/admin/leads"
            className="mt-6 inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Sign in to continue
          </Link>
        </Card>
      </main>
    );
  }

  if (forbidden) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
        <Card className="w-full max-w-md rounded-2xl p-8 text-center shadow-sm">
          <ShieldCheck className="mx-auto h-9 w-9 text-destructive" />
          <CardTitle className="mt-4 text-lg">Access denied</CardTitle>
          <p className="mt-2 text-sm text-muted-foreground">
            {session.user.email} is not listed as an administrator.
          </p>
          <Link href="/admin" className="mt-6 inline-block text-sm font-medium text-primary hover:underline">
            Back to admin console
          </Link>
        </Card>
      </main>
    );
  }

  const exportQuery = buildQuery(service, status, query);
  const newLeadCount = counts.byStatus.new ?? leads.filter((lead) => lead.status === "new").length;

  return (
    <div
      id="admin-app"
      data-theme={theme}
      className={cn("admin-app min-h-screen bg-background text-foreground", theme === "dark" && "dark")}
    >
      <AdminShell
        title="Lead Inbox"
        subtitle="Private client enquiries and submissions across all services"
        headerIcon={Inbox}
        breadcrumb="Services > Lead Inbox"
        groups={ADMIN_NAV_GROUPS}
        activeKey="leads"
        liveHref="/"
        notificationCount={newLeadCount}
        onNotifications={() => {
          setStatus("new");
          setSelectedId(null);
          setNotice("");
        }}
        actions={
          <div className="flex items-center gap-2.5">
            <a
              href={`/api/leads/export.csv${exportQuery}`}
              download
              className="h-10 px-4 rounded-xl border border-slate-700/60 bg-[#131B2E] hover:bg-slate-800 text-sm font-medium text-slate-200 flex items-center gap-2 transition-all shadow-sm"
            >
              <Download className="h-4 w-4" />
              <span>Export</span>
              <span className="text-xs text-slate-400">⌄</span>
            </a>
            <Button
              variant="outline"
              size="icon"
              className="h-10 w-10 rounded-xl border-slate-800 bg-[#111726] text-slate-400 hover:text-white"
              title="Refresh leads"
              onClick={() => void load()}
            >
              <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
            </Button>
          </div>
        }
        kpiStrip={<AdminKpiRow items={leadKpiItems} />}
      >
        <div className="space-y-5">

          {notice && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                {notice}
              </span>
              <button aria-label="Dismiss" onClick={() => setNotice("")}>
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          {error && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              <span>{error}</span>
              <button aria-label="Dismiss" onClick={() => setError("")}>
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Service sub-tabs */}
          <div className="rounded-2xl border border-slate-800/80 bg-[#111726]/90 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Filter by service source</span>
              <span className="text-xs text-slate-500">{counts.total} total enquiries</span>
            </div>
            <div className="flex gap-2 overflow-x-auto p-1 [scrollbar-width:thin]">
              {SERVICE_TABS.map((tab) => {
                const active = service === tab.key;
                const count =
                  tab.key === "all" ? counts.total : (counts.byService[tab.key] ?? 0);
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => changeService(tab.key)}
                    aria-current={active ? "page" : undefined}
                    title={tab.key === "all" ? "Every service" : LEAD_SERVICE_BLURBS[tab.key]}
                    className={cn(
                      "flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all",
                      active
                        ? "bg-indigo-600 text-white shadow-sm shadow-indigo-600/25"
                        : "text-slate-400 hover:bg-slate-800/60 hover:text-white border border-transparent",
                    )}
                  >
                    <tab.icon className="h-4 w-4" />
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        "rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                        active
                          ? "bg-white/20 text-white"
                          : "bg-slate-800 text-slate-400",
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search & Filter Toolbar */}
          <AdminToolbar
            searchQuery={query}
            onSearchChange={setQuery}
            searchPlaceholder="Search name, email, company or message..."
            filters={
              <>
                <Select value={status} onValueChange={(value) => setStatus(value as StatusFilter)}>
                  <SelectTrigger aria-label="Filter by status" className="h-10 w-[160px] sm:w-[180px] rounded-xl border-slate-800 bg-[#111726] text-xs font-medium text-slate-200 hover:border-slate-700">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-slate-800 bg-[#111726] text-white">
                    {STATUS_OPTIONS.map((option) => (
                      <SelectItem key={option.key} value={option.key}>
                        {option.label}
                        {option.key !== "all" && ` (${counts.byStatus[option.key] ?? 0})`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select
                  value={String(pageSize)}
                  onValueChange={(v) => {
                    setPageSize(Number(v));
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="h-10 w-[80px] rounded-xl border-slate-800 bg-[#111726] text-xs font-medium text-slate-200 hover:border-slate-700">
                    <SelectValue placeholder="10" />
                  </SelectTrigger>
                  <SelectContent className="border-slate-800 bg-[#111726] text-white">
                    <SelectItem value="5">5</SelectItem>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                  </SelectContent>
                </Select>
              </>
            }
          />

          {/* Leads table */}
          <div className="overflow-hidden rounded-2xl border border-slate-800/80 bg-[#111726]/90 shadow-xl shadow-black/20">
            <div className="p-0">
              {loading ? (
                <div className="space-y-2 p-6">
                  {[0, 1, 2, 3, 4].map((row) => (
                    <div key={row} className="h-12 animate-pulse rounded-xl bg-slate-800/50" />
                  ))}
                </div>
              ) : leads.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
                  <div className="rounded-2xl bg-indigo-500/10 p-4 border border-indigo-500/20">
                    <Inbox className="h-7 w-7 text-indigo-400" />
                  </div>
                  <h3 className="mt-4 text-sm font-semibold text-white">No leads here yet</h3>
                  <p className="mt-1 max-w-sm text-xs text-slate-400">
                    Enquiries submitted from the public pages will appear in this inbox.
                  </p>
                  {(query || status !== "all") && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-4 rounded-xl border-slate-700 bg-slate-800 text-slate-200 hover:text-white"
                      onClick={() => {
                        setQuery("");
                        setStatus("all");
                      }}
                    >
                      Clear filters
                    </Button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[860px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-800/80 bg-[#0C121E]/60 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        <th className="pl-6 pr-4 py-4">Contact</th>
                        {service === "all" && <th className="px-4 py-4">Service</th>}
                        <th className="px-4 py-4">Interest</th>
                        <th className="px-4 py-4">Status</th>
                        <th className="px-4 py-4">Received</th>
                        <th className="pl-4 pr-6 py-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/50">
                      {paginatedLeads.map((lead) => {
                        const ServiceIcon = SERVICE_ICONS[lead.service] ?? Mail;
                        return (
                          <tr
                            key={lead.id}
                            tabIndex={0}
                            onClick={() => openLead(lead)}
                            onKeyDown={(event) => {
                              if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault();
                                openLead(lead);
                              }
                            }}
                            className="cursor-pointer transition-colors hover:bg-slate-800/30 focus:bg-slate-800/30 focus:outline-none"
                          >
                            <td className="pl-6 pr-4 py-4">
                              <div className="flex items-center gap-3.5">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500/15 text-xs font-bold text-indigo-400 ring-1 ring-indigo-500/25">
                                  {lead.name.slice(0, 2).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold leading-tight text-white">{lead.name}</p>
                                  <p className="mt-0.5 truncate text-xs text-slate-400">
                                    {lead.email || lead.phone || "—"}
                                  </p>
                                </div>
                              </div>
                            </td>
                            {service === "all" && (
                              <td className="px-4 py-4">
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/15 px-3 py-1 text-xs font-medium text-purple-300">
                                  <ServiceIcon className="h-3.5 w-3.5" />
                                  {LEAD_SERVICE_LABELS[lead.service] ?? lead.service}
                                </span>
                              </td>
                            )}
                            <td className="px-4 py-4">
                              <p className="max-w-[240px] truncate text-xs font-medium text-slate-200">
                                {lead.subject || lead.kind || "General enquiry"}
                              </p>
                              {lead.organisation && (
                                <p className="mt-0.5 max-w-[240px] truncate text-[11px] text-slate-400">
                                  {lead.organisation}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-4">
                              <Badge
                                variant="outline"
                                className={cn(
                                  "rounded-full px-2.5 py-1 ring-1 ring-inset",
                                  LEAD_STATUS_TONES[lead.status] ?? LEAD_STATUS_TONES.new,
                                )}
                              >
                                {LEAD_STATUS_LABELS[lead.status] ?? lead.status}
                              </Badge>
                            </td>
                            <td className="px-4 py-4">
                              <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-slate-400">
                                <CalendarDays className="h-3.5 w-3.5" />
                                {formatDate(lead.createdAt)}
                              </span>
                            </td>
                            <td className="pl-4 pr-6 py-4 text-right">
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 hover:text-indigo-300">
                                View
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination Footer */}
              <AdminPagination
                currentPage={page}
                totalPages={totalLeadPages}
                totalItems={leads.length}
                pageSize={pageSize}
                onPageChange={setPage}
                entityName="leads"
              />
            </div>
          </div>
        </div>
      </AdminShell>

      {/* Detail drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
          <button
            aria-label="Close lead details"
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSelectedId(null)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-slate-800 bg-[#111726] shadow-2xl text-slate-200">
            <div className="flex items-center gap-3 border-b border-border px-5 py-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-blue-500/25 bg-blue-500/15 text-blue-400">
                <Users className="h-5 w-5" />
              </span>
              <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-blue-500 px-1.5 text-[11px] font-bold text-white">
                1
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold">Lead details</h2>
                <p className="truncate text-xs text-muted-foreground">
                  {LEAD_SERVICE_LABELS[selected.service] ?? selected.service} enquiry
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="ml-auto"
                onClick={() => setSelectedId(null)}
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <section className="space-y-2">
                  <SectionLabel>From</SectionLabel>
                  <div className="flex min-h-24 gap-3 rounded-xl border border-border bg-muted/20 p-4">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-500/20 bg-blue-500/10 text-blue-400">
                      <UserRound className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{selected.name}</p>
                      <a href={`mailto:${selected.email}`} className="block truncate text-xs text-primary hover:underline">
                        {selected.email || "No email"}
                      </a>
                      {selected.phone && (
                        <a href={`tel:${selected.phone}`} className="block text-xs text-muted-foreground hover:underline">
                          {selected.phone}
                        </a>
                      )}
                      {selected.organisation && (
                        <p className="mt-1 text-xs text-muted-foreground">{selected.organisation}</p>
                      )}
                    </div>
                  </div>
                </section>

                <section className="space-y-2">
                  <SectionLabel>Received At</SectionLabel>
                  <div className="flex min-h-24 items-center gap-3 rounded-xl border border-border bg-muted/20 p-4 text-sm">
                    <CalendarDays className="h-4 w-4 shrink-0 text-blue-400" />
                    {formatDate(selected.createdAt)}
                  </div>
                </section>

                <section className="space-y-2">
                  <SectionLabel>Interest</SectionLabel>
                  <div className="rounded-xl border border-violet-500/15 bg-violet-500/5 p-3 text-sm font-medium">
                    {selected.subject || selected.kind || "General enquiry"}
                  </div>
                </section>

                <section className="space-y-2">
                  <SectionLabel>Reference</SectionLabel>
                  <div className="rounded-xl border border-violet-500/15 bg-violet-500/5 p-3 font-mono text-xs">
                    {selected.reference || "—"}
                  </div>
                </section>

                <section className="space-y-2 sm:col-span-2">
                  <SectionLabel>Message</SectionLabel>
                  <p className="whitespace-pre-wrap rounded-xl border border-border bg-muted/30 p-3 text-sm leading-relaxed">
                    {selected.message || "—"}
                  </p>
                </section>

                <section className="space-y-2">
                  <SectionLabel>Pipeline status</SectionLabel>
                  <Select
                    value={draft.status}
                    onValueChange={(value) =>
                      setDraft((current) => ({ ...current, status: value as LeadStatus }))
                    }
                  >
                    <SelectTrigger className="h-10 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STATUS_OPTIONS.filter((option) => option.key !== "all").map((option) => (
                        <SelectItem key={option.key} value={option.key}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </section>

                <section className="space-y-2">
                  <SectionLabel>Internal notes</SectionLabel>
                  <Textarea
                    value={draft.notes}
                    onChange={(event) => setDraft((current) => ({
                      ...current,
                      notes: event.target.value,
                    }))}
                    rows={6}
                    maxLength={500}
                    placeholder="Call back tomorrow, send proposal…"
                    className="resize-y"
                  />
                  <p className="text-right text-[10px] tabular-nums text-muted-foreground">
                    {draft.notes.length}/500
                  </p>
                </section>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-4">
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive hover:text-destructive"
                onClick={() => void remove(selected)}
                disabled={saving}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </Button>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setSelectedId(null)}>
                  Cancel
                </Button>
                <Button
                  className="rounded-lg bg-gradient-to-r from-blue-500 to-indigo-600 px-5 font-semibold text-white shadow-lg shadow-blue-500/20 hover:from-blue-400 hover:to-indigo-500"
                  size="sm"
                  onClick={() => void save()}
                  disabled={saving}
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save changes
                </Button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
