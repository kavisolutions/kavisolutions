"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  CalendarDays,
  ClipboardList,
  Award,
  FolderKanban,
  GraduationCap,
  HandCoins,
  Headset,
  Image as ImageIcon,
  IndianRupee,
  Inbox,
  LayoutDashboard,
  Loader2,
  MessageSquareText,
  RefreshCw,
  ShieldCheck,
  Sprout,
  Trophy,
  Wallet,
} from "lucide-react";

import {
  AdminShell,
  AdminKpiRow,
  type AdminKpiItem,
} from "@/components/admin/shared";
import ProgrammeOverview from "@/components/admin/programme/ProgrammeOverview";
import ProgrammePanel from "@/components/admin/programme/ProgrammePanel";
import StipendGenerator from "@/components/admin/programme/StipendGenerator";
import { LeadInbox } from "@/components/admin/leads/LeadInbox";
import { ServiceCertificatesPanel } from "@/components/admin/core/ServiceCertificatesPanel";
import { ServiceProjectsPanel } from "@/components/admin/core/ServiceProjectsPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/lib/auth-context";
import { adminRequest, type FellowshipAdminApplication } from "@/lib/fellowship-admin";
import {
  PROGRAMME_RESOURCES,
  programmeResource,
  type ProgrammeCollegeOption,
} from "@/lib/programme-admin";
import {
  ADMIN_SERVICES_GROUP,
  PROGRAMME_WORKSPACE_GROUP,
} from "@/lib/admin-nav";
import { cn } from "@/lib/utils";

const NAV_GROUPS = [PROGRAMME_WORKSPACE_GROUP, ADMIN_SERVICES_GROUP];

const TABS = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "colleges", label: "Colleges", icon: GraduationCap },
  { key: "sessions", label: "Sessions", icon: CalendarDays },
  { key: "questions", label: "Field FAQs", icon: MessageSquareText },
  { key: "content", label: "Content", icon: ImageIcon },
  { key: "inquiries", label: "Care queue", icon: Headset },
  { key: "fees", label: "Fees", icon: IndianRupee },
  { key: "stipends", label: "Payroll", icon: Wallet },
  { key: "clients", label: "Client work", icon: BriefcaseBusiness },
  { key: "placements", label: "Placements", icon: Trophy },
  { key: "donations", label: "Donations", icon: HandCoins },
  { key: "gurukulam", label: "Gurukulam", icon: Sprout },
  { key: "projects", label: "Projects", icon: FolderKanban },
  { key: "certificates", label: "Certificates", icon: Award },
  { key: "lead-inbox", label: "Lead inbox", icon: Inbox },
] as const;

type TabKey = (typeof TABS)[number]["key"];

export default function ProgrammeAdminPage() {
  const { session, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<TabKey>("overview");
  const [applications, setApplications] = useState<FellowshipAdminApplication[]>([]);
  const [colleges, setColleges] = useState<ProgrammeCollegeOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [forbidden, setForbidden] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [applicationData, collegeData] = await Promise.all([
        adminRequest<{ applications: FellowshipAdminApplication[] }>(
          "/api/fellowship-applications",
        ),
        adminRequest<{ items: ProgrammeCollegeOption[] }>(
          "/api/fellowship-programme/admin/colleges?limit=1000",
        ),
      ]);
      setApplications(applicationData.applications ?? []);
      setColleges(collegeData.items ?? []);
      setForbidden(false);
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "Could not load programme data.";
      if (message.toLowerCase().includes("forbidden") || message.toLowerCase().includes("admin")) {
        setForbidden(true);
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authLoading || !session) return;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [authLoading, load, session]);

  const resource = useMemo(
    () =>
      tab === "overview" ||
      tab === "lead-inbox" ||
      tab === "projects" ||
      tab === "certificates"
        ? null
        : programmeResource(tab),
    [tab],
  );

  if (authLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
        <Card className="w-full max-w-sm rounded-2xl border-border/70 text-center shadow-lg">
          <CardContent className="flex flex-col items-center gap-3 py-10">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-600">
              <Loader2 className="h-6 w-6 animate-spin" />
            </span>
            <Badge
              variant="outline"
              className="rounded-full border-violet-500/20 bg-violet-500/10 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-violet-600"
            >
              Programme
            </Badge>
            <p className="text-sm text-muted-foreground">Checking admin access…</p>
          </CardContent>
        </Card>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-foreground">
        <Card className="w-full max-w-md rounded-2xl border-border/70 text-center shadow-xl">
          <CardHeader className="pb-3">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/10 text-violet-600">
              <ClipboardList className="h-6 w-6" />
            </div>
            <Badge
              variant="outline"
              className="mx-auto rounded-full border-violet-500/20 bg-violet-500/10 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-violet-600"
            >
              Private workspace
            </Badge>
            <CardTitle className="mt-3 text-xl">Programme operations</CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href="/login?next=/admin/programme"
              className="text-sm font-medium text-primary hover:underline"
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
      <main className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-foreground">
        <Card className="w-full max-w-md rounded-2xl border-border/70 text-center shadow-xl">
          <CardHeader className="pb-3">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <Badge
              variant="outline"
              className="mx-auto rounded-full border-destructive/30 bg-destructive/10 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-destructive"
            >
              Access denied
            </Badge>
            <CardTitle className="mt-3 text-xl">Programme operations</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            {session.user.email} is not listed as an administrator.
          </CardContent>
        </Card>
      </main>
    );
  }

  const programmeKpis: AdminKpiItem[] = [
    {
      label: "Operational Registers",
      value: TABS.length - 4,
      note: "Live tracked registers",
      icon: BriefcaseBusiness,
      color: "purple",
    },
    {
      label: "College Outreach",
      value: colleges.length,
      note: "Partner universities",
      icon: GraduationCap,
      color: "emerald",
    },
    {
      label: "Client Work & Fees",
      value: "Active",
      note: "Delivery tracking",
      icon: Wallet,
      color: "amber",
    },
    {
      label: "Placement Career",
      value: "Continuous",
      note: "Studio transitions",
      icon: Trophy,
      color: "cyan",
    },
  ];

  return (
    <AdminShell
      title="Programme Operations"
      subtitle="Outreach registers, student care, fees, client work, placements and donations"
      headerIcon={BriefcaseBusiness}
      breadcrumb="Services > Programme Operations"
      groups={NAV_GROUPS}
      activeKey={tab}
      requiredPermission="workspace.programme"
      onNavigate={(key) => setTab(key as TabKey)}
      liveHref="/"
      actions={
        <div className="flex items-center gap-2.5">
          <Link href="/admin/fellowship">
            <Button
              variant="outline"
              size="sm"
              className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-[#131B2E] text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Fellowship Admissions
            </Button>
          </Link>
          <Button
            variant="outline"
            size="icon"
            className="h-10 w-10 rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            onClick={() => void load()}
            disabled={loading}
            title="Refresh data"
          >
            <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
          </Button>
        </div>
      }
      kpiStrip={<AdminKpiRow items={programmeKpis} />}
    >
      <div className="space-y-5">
        {error && (
          <Card className="rounded-2xl border-destructive/30 bg-destructive/5">
            <CardContent className="flex flex-wrap items-center gap-2 p-4 text-xs text-destructive">
              <Badge
                variant="outline"
                className="rounded-full border-destructive/30 bg-destructive/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-destructive"
              >
                Action needed
              </Badge>
              <span>{error}</span>
            </CardContent>
          </Card>
        )}

        <div className="space-y-4">
          {tab === "overview" && <ProgrammeOverview />}
          {tab === "lead-inbox" && (
            <LeadInbox service="gurukulam" title="Gurukulam lead inbox" />
          )}
          {tab === "projects" && <ServiceProjectsPanel service="gurukulam" />}
          {tab === "certificates" && <ServiceCertificatesPanel service="gurukulam" />}
          {tab === "stipends" && (
            <div className="space-y-4">
              <StipendGenerator
                applications={applications}
                onGenerated={() => setRefreshKey((current) => current + 1)}
              />
              {resource && (
                <ProgrammePanel
                  key={`${resource.key}-${refreshKey}`}
                  resource={resource}
                  applications={applications}
                  colleges={colleges}
                  refreshKey={refreshKey}
                />
              )}
            </div>
          )}
          {tab !== "overview" && tab !== "stipends" && resource && (
            <ProgrammePanel
              key={resource.key}
              resource={resource}
              applications={applications}
              colleges={colleges}
            />
          )}
        </div>

        <Card className="rounded-2xl border-border/70 bg-muted/20 shadow-none">
          <CardContent className="flex flex-wrap items-center gap-2 p-4 text-[11px] text-muted-foreground">
            <Badge
              variant="outline"
              className="rounded-full border-border bg-background/60 px-2.5 py-0.5 text-[10px] font-semibold"
            >
              INR
            </Badge>
            <span>
              Only {PROGRAMME_RESOURCES.length} operational registers are shown. Money values are
              recorded in INR. The website does not collect online payments for fees or donations.
            </span>
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
