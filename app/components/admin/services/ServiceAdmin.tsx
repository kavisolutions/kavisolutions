"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Eye,
  Globe,
  Inbox,
  LayoutDashboard,
  Loader2,
  Mail,
  RefreshCw,
  Users,
} from "lucide-react";

import {
  AdminKpiRow,
  AdminShell,
  type AdminKpiItem,
} from "@/components/admin/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ADMIN_SERVICES_GROUP } from "@/lib/admin-nav";
import { useAuth } from "@/lib/auth-context";
import {
  LEAD_STATUS_LABELS,
  LEAD_STATUS_TONES,
  type Lead,
  type LeadListResponse,
} from "@/lib/leads";
import {
  normalizePageVisibility,
  type PageVisibility,
} from "@/lib/public-pages";
import { updatePageVisibilityCache } from "@/lib/use-page-visibility";
import { serviceAdmin } from "@/lib/service-admin";
import { cn } from "@/lib/utils";

type TabKey = "overview" | "leads" | "visibility";

const formatDate = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

export function ServiceAdmin({ serviceKey }: { serviceKey: string }) {
  const service = serviceAdmin(serviceKey);
  const { session, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<TabKey>("overview");
  const [pageVisibility, setPageVisibility] = useState<PageVisibility | null>(null);
  const [savingPage, setSavingPage] = useState(false);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loadingLeads, setLoadingLeads] = useState(Boolean(service.leadService));
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const requests: Promise<Response>[] = [
        fetch("/api/pages", { credentials: "include", cache: "no-store" }),
      ];
      if (service.leadService) {
        requests.push(
          fetch(`/api/leads?service=${service.leadService}`, {
            credentials: "include",
          }),
        );
      }

      const [pagesRes, leadsRes] = await Promise.all(requests);
      if (pagesRes.ok) {
        const data = (await pagesRes.json().catch(() => null)) as {
          pages?: unknown;
        } | null;
        const next = normalizePageVisibility(data?.pages);
        setPageVisibility(next);
        updatePageVisibilityCache(next);
      }

      if (leadsRes) {
        if (leadsRes.status === 401 || leadsRes.status === 403) {
          setError("Sign in as an administrator to view leads.");
        } else if (leadsRes.ok) {
          const data = (await leadsRes.json().catch(() => null)) as LeadListResponse | null;
          setLeads(data?.leads ?? []);
        }
      }
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setLoadingLeads(false);
    }
  }, [service.leadService]);

  useEffect(() => {
    if (authLoading || !session) return;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [authLoading, session, load, service.leadService]);

  const togglePage = async (next: boolean) => {
    if (savingPage) return;
    setSavingPage(true);
    setError("");

    try {
      const res = await fetch("/api/pages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ [service.pageKey]: next }),
      });
      const data = (await res.json().catch(() => null)) as { pages?: unknown } | null;
      if (!res.ok) {
        setError("Could not update page visibility.");
        return;
      }
      const updated = normalizePageVisibility(data?.pages);
      setPageVisibility(updated);
      updatePageVisibilityCache(updated);
      setNotice(next ? `${service.label} page published` : `${service.label} page hidden`);
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setSavingPage(false);
    }
  };

  const pageEnabled = pageVisibility?.[service.pageKey] ?? null;
  const activeLeads = leads.filter((lead) => lead.status !== "lost");

  const kpis: AdminKpiItem[] = [
    {
      label: "Page Status",
      value: pageEnabled === null ? "Loading" : pageEnabled ? "Published" : "Hidden",
      note: service.liveHref,
      icon: Globe,
      color: pageEnabled ? "emerald" : "amber",
    },
    {
      label: "Open Leads",
      value: service.leadService ? activeLeads.length : "—",
      note: service.leadService ? "Current pipeline" : "No dedicated form",
      icon: Inbox,
      color: "purple",
    },
    {
      label: "Public Route",
      value: service.liveHref,
      note: "Live URL",
      icon: ArrowUpRight,
      color: "cyan",
    },
    {
      label: "Admin Scope",
      value: "Service",
      note: "Workspace changes by service",
      icon: Users,
      color: "amber",
    },
  ];

  const workspaceItems = [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    { key: "leads", label: service.leadService ? "Enquiries" : "Lead route", icon: Inbox },
    { key: "visibility", label: "Page visibility", icon: Eye },
  ];

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-[#090E17] text-slate-900 dark:text-white">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-[#090E17] px-4">
        <Card className="w-full max-w-md border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-900 dark:text-white">
          <CardHeader>
            <CardTitle>{service.label} admin</CardTitle>
          </CardHeader>
          <CardContent>
            <Link href="/login?next=/admin" className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline">
              Sign in to continue
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <AdminShell
      title={`${service.label}`}
      subtitle={service.description}
      breadcrumb={`Services > ${service.label}`}
      headerIcon={service.icon}
      kpiStrip={<AdminKpiRow items={kpis} />}
      groups={[
        { label: "Workspace", items: workspaceItems },
        ADMIN_SERVICES_GROUP,
      ]}
      activeKey={tab}
      activeServiceKey={service.navKey}
      requiredPermission={
        {
          web: "service.web",
          mobile: "service.mobile",
          product: "service.product",
          marketing: "service.marketing",
          "ai-blockchain": "service.ai_blockchain",
          financial: "service.financial",
          government: "service.government",
          farms: "service.farms",
        }[service.key]
      }
      onNavigate={(key) => setTab(key as TabKey)}
      liveHref={service.liveHref}
      notice={notice}
      error={error}
      actions={
        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            className="h-10 rounded-xl border-slate-200 dark:border-slate-700/60 bg-white dark:bg-[#131B2E] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
            onClick={() => void load()}
          >
            <RefreshCw className={cn("mr-2 h-4 w-4", loadingLeads && "animate-spin")} />
            Refresh
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {tab === "overview" && (
          <>
            <div className="grid gap-4 md:grid-cols-3">
              <Card className="rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726]">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-slate-900 dark:text-slate-200">Public page</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-slate-500 dark:text-slate-400">
                  <p>{service.description}</p>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className={cn(
                        "rounded-full",
                        pageEnabled
                          ? "border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                          : "border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300",
                      )}
                    >
                      {pageEnabled === null ? "Loading" : pageEnabled ? "Published" : "Hidden"}
                    </Badge>
                    <code className="text-xs text-slate-500">{service.liveHref}</code>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={service.liveHref}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Open live page <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setTab("visibility")}
                      className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    >
                      Manage visibility
                    </button>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726]">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-slate-900 dark:text-slate-200">Enquiries</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-slate-500 dark:text-slate-400">
                  {service.leadService ? (
                    <>
                      <p>
                        <span className="text-2xl font-bold text-slate-900 dark:text-white">{activeLeads.length}</span>{" "}
                        open leads in this service pipeline.
                      </p>
                      <button
                        type="button"
                        onClick={() => setTab("leads")}
                        className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        View enquiries
                      </button>
                    </>
                  ) : (
                    <>
                      <p>This service uses the shared contact form, so it has no separate lead pipeline.</p>
                      <Link
                        href="/admin/leads?service=contact"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        Open contact leads <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card className="rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726]">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm text-slate-900 dark:text-slate-200">Admin scope</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3 text-sm text-slate-500 dark:text-slate-400">
                  <p>
                    The Workspace sidebar is scoped to this service. The Services list stays
                    available for switching to another admin area.
                  </p>
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Back to core workspace
                  </Link>
                </CardContent>
              </Card>
            </div>

            <Card className="rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726]">
              <CardHeader>
                <CardTitle className="text-sm text-slate-900 dark:text-slate-200">Service page</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-slate-500 dark:text-slate-400">
                <p>
                  This admin screen is the service home for{" "}
                  <span className="font-semibold text-slate-900 dark:text-white">{service.label}</span>. Use the
                  Workspace items to review visibility and enquiries.
                </p>
              </CardContent>
            </Card>
          </>
        )}

        {tab === "leads" && (
          <Card className="overflow-hidden rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726]">
            <CardHeader className="flex flex-row items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <div>
                <CardTitle className="text-sm text-slate-900 dark:text-slate-200">
                  {service.leadService ? "Service enquiries" : "Service lead route"}
                </CardTitle>
                <p className="mt-1 text-xs text-slate-500">{service.label}</p>
              </div>
              {service.leadService && (
                <Link
                  href={`/admin/leads?service=${service.leadService}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Open full inbox <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </CardHeader>
            <CardContent className="p-0">
              {!service.leadService ? (
                <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  <Inbox className="mx-auto mb-3 h-7 w-7 text-slate-400 dark:text-slate-500" />
                  <p className="font-medium text-slate-900 dark:text-white">No dedicated lead form for this service.</p>
                  <p className="mt-1 text-xs">
                    General project enquiries arrive through the shared contact form.
                  </p>
                  <Link
                    href="/admin/leads?service=contact"
                    className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Open contact leads <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ) : loadingLeads ? (
                <div className="flex h-40 items-center justify-center text-slate-500 dark:text-slate-400">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading enquiries…
                </div>
              ) : leads.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  <Mail className="mx-auto mb-3 h-7 w-7 text-slate-400 dark:text-slate-500" />
                  No enquiries yet for this service.
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="border-slate-200 dark:border-slate-800 hover:bg-transparent">
                      <TableHead className="pl-6 text-slate-500 dark:text-slate-400">Contact</TableHead>
                      <TableHead className="text-slate-500 dark:text-slate-400">Subject</TableHead>
                      <TableHead className="text-slate-500 dark:text-slate-400">Status</TableHead>
                      <TableHead className="pr-6 text-right text-slate-500 dark:text-slate-400">Received</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {leads.slice(0, 20).map((lead) => (
                      <TableRow key={lead.id} className="border-slate-100 dark:border-slate-800/70">
                        <TableCell className="pl-6">
                          <p className="font-medium text-slate-900 dark:text-white">{lead.name}</p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{lead.email}</p>
                        </TableCell>
                        <TableCell className="max-w-[320px] truncate text-slate-700 dark:text-slate-300">
                          {lead.subject || lead.message}
                        </TableCell>
                        <TableCell>
                          <span
                            className={cn(
                              "inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1",
                              LEAD_STATUS_TONES[lead.status],
                            )}
                          >
                            {LEAD_STATUS_LABELS[lead.status]}
                          </span>
                        </TableCell>
                        <TableCell className="pr-6 text-right text-slate-500 dark:text-slate-400">
                          {formatDate(lead.createdAt)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        )}

        {tab === "visibility" && (
          <Card className="rounded-2xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726]">
            <CardHeader>
              <CardTitle className="text-sm text-slate-900 dark:text-slate-200">Public page visibility</CardTitle>
              <p className="text-xs text-slate-500">
                Hiding this page makes {service.liveHref} return 404 and removes its navigation
                links.
              </p>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-xl ring-1",
                    pageEnabled
                      ? "bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 ring-emerald-500/20 dark:ring-emerald-500/25"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 ring-slate-200 dark:ring-slate-700",
                  )}
                >
                  {pageEnabled ? <CheckCircle2 className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {pageEnabled === null ? "Loading…" : pageEnabled ? "Published" : "Hidden"}
                  </p>
                  <p className="text-xs text-slate-500">{service.liveHref}</p>
                </div>
              </div>
              <Switch
                checked={pageEnabled === true}
                disabled={savingPage || pageEnabled === null}
                onCheckedChange={(next) => void togglePage(next)}
                aria-label={`${pageEnabled ? "Hide" : "Publish"} ${service.label}`}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </AdminShell>
  );
}
