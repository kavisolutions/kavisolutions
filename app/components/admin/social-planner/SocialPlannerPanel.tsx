"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bot,
  CalendarDays,
  Check,
  FileText,
  ListChecks,
  PartyPopper,
  Plus,
  RefreshCw,
  Send,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type PlannerTab = "calendar" | "series" | "festivals";

type CalendarItem = {
  id: string;
  publishDate: string;
  publishTime: string;
  kind: string;
  title: string;
  platforms: string[];
  requiredBots: string[];
  connectionIds?: string[];
  assetKind: string;
  assetPath: string | null;
  coverPath: string | null;
  captions?: Record<string, string>;
  storyboard?: { day?: number; script?: unknown };
  status: string;
  seriesId: string | null;
  seriesDayId: string | null;
  festivalId: string | null;
  createdAt: string;
  generationStartedAt: string | null;
  publishAt: string | null;
  canPush: boolean;
  approvals: Array<{ bot: string; status: string }>;
};

type SeriesRow = {
  id: string;
  topic: string;
  audience: string;
  totalDays: number;
  startDate: string;
  status: string;
  dayCount: number;
  scheduledCount: number;
  publishedCount: number;
};

type FestivalRow = {
  id: string;
  date: string;
  name: string;
  region: string;
  greeting: string;
  hashtags: string[];
  enabled: boolean;
  connectionIds?: string[];
};

type ConnectionOption = {
  id: string;
  name: string;
  accounts: Array<{ platform: string }>;
};

type Overview = {
  enabled: boolean;
  timezone: string;
  bots: {
    linkedin: { configured: boolean; webhookSecret: boolean };
    video: { configured: boolean; webhookSecret: boolean };
  };
  counts: Record<string, number>;
  seriesCount: number;
  next: Array<{ id: string; title: string; publishDate: string; publishTime: string }>;
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-indigo-400 dark:border-slate-700 dark:bg-[#0B101B] dark:text-white dark:placeholder:text-slate-600";

const smallButton =
  "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 transition-colors hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800";

const today = (offset = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return date.toISOString().slice(0, 10);
};

function statusTone(status: string) {
  if (status === "published" || status === "approved") return "green";
  if (status === "pending_approval" || status === "planned" || status === "script_ready") return "amber";
  if (status === "rejected" || status === "failed") return "red";
  if (status === "superseded") return "slate";
  return "blue";
}

function ToneBadge({ tone = "slate", children }: { tone?: string; children: React.ReactNode }) {
  const tones: Record<string, string> = {
    green: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
    amber: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
    red: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
    blue: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300",
    slate: "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400",
  };
  return (
    <Badge
      variant="outline"
      className={cn("rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide", tones[tone] ?? tones.slate)}
    >
      {children}
    </Badge>
  );
}

function AccountPicker({
  connections,
  value,
  onChange,
}: {
  connections: ConnectionOption[];
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const all = value.length === 0;
  const toggle = (id: string, checked: boolean) => {
    const current = all ? [] : value;
    const next = checked ? [...current, id] : current.filter((item) => item !== id);
    onChange(next.length === 0 ? [] : next);
  };
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-700 dark:bg-slate-900/40">
      <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200">
        <input
          type="checkbox"
          checked={all}
          onChange={(event) => onChange(event.target.checked ? [] : connections.map((c) => c.id))}
        />
        All accounts
      </label>
      <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
        Leave All checked to publish to every connected account for the selected platforms.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {connections.map((connection) => (
          <label
            key={connection.id}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[10px] text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300",
              all && "opacity-50",
            )}
          >
            <input
              type="checkbox"
              disabled={all}
              checked={!all && value.includes(connection.id)}
              onChange={(event) => toggle(connection.id, event.target.checked)}
            />
            {connection.name}
          </label>
        ))}
        {connections.length === 0 && (
          <span className="text-[10px] text-slate-500 dark:text-slate-400">
            No named accounts yet. Add them in Social agent → Overview → Accounts.
          </span>
        )}
      </div>
    </div>
  );
}

function PanelCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <Card className={cn("rounded-2xl border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111726]", className)}>
      <CardContent className="p-5">{children}</CardContent>
    </Card>
  );
}

export function SocialPlannerPanel() {
  const [tab, setTab] = useState<PlannerTab>("calendar");
  const [overview, setOverview] = useState<Overview | null>(null);
  const [calendar, setCalendar] = useState<CalendarItem[]>([]);
  const [series, setSeries] = useState<SeriesRow[]>([]);
  const [festivals, setFestivals] = useState<FestivalRow[]>([]);
  const [connections, setConnections] = useState<ConnectionOption[]>([]);
  const [filters, setFilters] = useState({ platform: "", status: "" });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [dayOpen, setDayOpen] = useState(false);
  const [scriptItem, setScriptItem] = useState<CalendarItem | null>(null);
  const [scriptText, setScriptText] = useState("");
  const [scriptError, setScriptError] = useState("");

  const [seriesForm, setSeriesForm] = useState({
    topic: "",
    totalDays: 30,
    startDate: today(1),
    audience: "beginners",
    connectionIds: [] as string[],
  });
  const [festivalForm, setFestivalForm] = useState({
    date: today(30),
    name: "",
    greeting: "",
    hashtags: "",
    connectionIds: [] as string[],
  });
  const [dayForm, setDayForm] = useState({
    date: today(3),
    time: "17:00",
    title: "",
    day: "",
    platforms: ["linkedin"] as string[],
    assetKind: "image",
    assetPath: "",
    caption: "",
    connectionIds: [] as string[],
  });

  const api = useCallback(async <T,>(path: string, options: RequestInit = {}): Promise<T> => {
    const response = await fetch(`/api/admin/social-planner${path}`, {
      credentials: "include",
      cache: "no-store",
      ...options,
      headers: {
        ...(options.body ? { "content-type": "application/json" } : {}),
        ...options.headers,
      },
    });
    const data = (await response.json().catch(() => null)) as
      | (T & { error?: string; message?: string | string[] })
      | null;
    if (!response.ok) {
      const detail = data?.error ?? data?.message;
      throw new Error(
        Array.isArray(detail) ? detail.join(", ") : detail ?? `Request failed (${response.status})`,
      );
    }
    return data as T;
  }, []);

  const load = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setBusy("refresh");
      setError("");
      try {
        const [overviewData, calendarData, seriesData, festivalData, connectionData] = await Promise.all([
          api<Overview>("/overview"),
          api<{ items: CalendarItem[] }>(`/calendar?from=${today(-7)}&to=${today(120)}`),
          api<{ series: SeriesRow[] }>("/series"),
          api<{ festivals: FestivalRow[] }>("/festivals"),
          fetch("/api/admin/social/connections", { credentials: "include", cache: "no-store" })
            .then((response) => (response.ok ? response.json() : []))
            .catch(() => []),
        ]);
        setOverview(overviewData);
        setCalendar(calendarData?.items ?? []);
        setSeries(seriesData?.series ?? []);
        setFestivals(festivalData?.festivals ?? []);
        setConnections(Array.isArray(connectionData) ? (connectionData as ConnectionOption[]) : []);
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : "Could not load the social planner");
      } finally {
        setLoading(false);
        setBusy("");
      }
    },
    [api],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const visibleCalendar = useMemo(
    () =>
      calendar.filter((item) => {
        if (filters.platform && !(item.platforms ?? []).includes(filters.platform)) return false;
        if (filters.status && item.status !== filters.status) return false;
        return true;
      }),
    [calendar, filters],
  );

  const counts = useMemo(() => {
    const base = { planned: 0, pending_approval: 0, approved: 0, published: 0, superseded: 0 };
    return { ...base, ...(overview?.counts ?? {}) };
  }, [overview]);

  const run = async (key: string, action: () => Promise<unknown>, success: string) => {
    setBusy(key);
    setError("");
    setMessage("");
    try {
      await action();
      setMessage(success);
      await load();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Action failed");
    } finally {
      setBusy("");
    }
  };

  const createDay = async () => {
    if (!dayForm.title.trim()) return;
    await run(
      "create-day",
      async () => {
        const result = await api<{ calendarId?: string }>("/calendar", {
          method: "POST",
          body: JSON.stringify({
            date: dayForm.date,
            time: dayForm.time,
            title: dayForm.title,
            platforms: dayForm.platforms,
            assetKind: dayForm.assetKind,
            assetPath: dayForm.assetPath.trim() || undefined,
            caption: dayForm.caption || dayForm.title,
            day: dayForm.day ? Number(dayForm.day) : undefined,
            connectionIds: dayForm.connectionIds,
          }),
        });
        if (!result?.calendarId) throw new Error("Could not create the day");
        setDayOpen(false);
        setDayForm({
          date: today(3),
          time: "17:00",
          title: "",
          day: "",
          platforms: ["linkedin"],
          assetKind: "image",
          assetPath: "",
          caption: "",
          connectionIds: [],
        });
      },
      "Day created",
    );
  };

  const createSeries = async (event: React.FormEvent) => {
    event.preventDefault();
    await run(
      "series-create",
      async () => {
        const data = await api<{ series?: { id?: string } }>("/series", {
          method: "POST",
          body: JSON.stringify({
            topic: seriesForm.topic.trim(),
            totalDays: Number(seriesForm.totalDays),
            startDate: seriesForm.startDate,
            audience: seriesForm.audience || "beginners",
            connectionIds: seriesForm.connectionIds,
          }),
        });
        if (data?.series?.id) {
          await api(`/series/${data.series.id}/activate`, { method: "POST" });
        }
      },
      "Series created and scheduled.",
    );
    setSeriesForm((current) => ({ ...current, topic: "" }));
  };

  const createFestival = async (event: React.FormEvent) => {
    event.preventDefault();
    await run(
      "festival-create",
      async () => {
        const data = await api<{ id?: string }>("/festivals", {
          method: "POST",
          body: JSON.stringify({
            date: festivalForm.date,
            name: festivalForm.name.trim(),
            greeting: festivalForm.greeting.trim() || `Happy ${festivalForm.name.trim()}!`,
            hashtags: festivalForm.hashtags
              .split(",")
              .map((tag) => tag.trim().replace(/^#/, ""))
              .filter(Boolean),
            connectionIds: festivalForm.connectionIds,
          }),
        });
        if (data?.id) await api(`/festivals/${data.id}/schedule`, { method: "POST" });
      },
      "Festival created and added to the calendar.",
    );
    setFestivalForm((current) => ({ ...current, name: "", greeting: "", hashtags: "" }));
  };

  const saveScript = async () => {
    if (!scriptItem) return;
    setScriptError("");
    let parsed: unknown;
    try {
      parsed = JSON.parse(scriptText);
    } catch (parseError) {
      setScriptError(parseError instanceof Error ? parseError.message : "Invalid JSON");
      return;
    }
    setBusy(`save-script-${scriptItem.id}`);
    try {
      await api(`/calendar/${scriptItem.id}/script`, {
        method: "PUT",
        body: JSON.stringify({ script: parsed, day: scriptItem.storyboard?.day }),
      });
      setScriptItem(null);
      setMessage("Script saved");
      await load();
    } catch (saveError) {
      setScriptError(saveError instanceof Error ? saveError.message : "Save failed");
    } finally {
      setBusy("");
    }
  };

  const deleteCalendar = async (item: CalendarItem) => {
    const confirmed = await confirmDialog({
      title: `Reject ${item.title}?`,
      description: "The item stays in the calendar as rejected and is not published.",
      confirmLabel: "Reject",
      tone: "danger",
    });
    if (!confirmed) return;
    await run(
      `reject-${item.id}`,
      () => api(`/calendar/${item.id}/reject`, { method: "POST" }),
      `Rejected ${item.title}`,
    );
  };

  const publish = async (item: CalendarItem) => {
    const confirmed = await confirmDialog({
      title: `Publish ${item.title}?`,
      description: `This posts publicly to ${(item.platforms ?? []).join(", ")}.`,
      confirmLabel: "Publish now",
      tone: "danger",
    });
    if (!confirmed) return;
    await run(
      `publish-${item.id}`,
      () => api(`/calendar/${item.id}/publish`, { method: "POST" }),
      `Published ${item.title}`,
    );
  };

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400">
        <RefreshCw className="h-4 w-4 animate-spin" /> Loading social planner...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Social Planner</h2>
            <ToneBadge tone={overview?.enabled ? "green" : "red"}>
              {overview?.enabled ? "Active" : "Disabled"}
            </ToneBadge>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Calendar, topic series, festival posts and two-bot approval routing.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load(true)}>
          <RefreshCw className={cn("h-3.5 w-3.5", busy === "refresh" && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {(error || message) && (
        <div
          className={cn(
            "rounded-xl border px-4 py-3 text-xs",
            error
              ? "border-destructive/30 bg-destructive/10 text-destructive"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
          )}
        >
          {error || message}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Planned", counts.planned],
          ["Pending approval", counts.pending_approval],
          ["Approved", counts.approved],
          ["Published", counts.published],
        ].map(([label, value]) => (
          <PanelCard key={label}>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-500">
              {label}
            </p>
            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{value ?? 0}</p>
          </PanelCard>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <PanelCard className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-900 dark:text-white">LinkedIn bot</p>
            <p className="mt-1 text-[11px] text-slate-500">LinkedIn only</p>
          </div>
          <ToneBadge tone={overview?.bots.linkedin.configured ? "green" : "amber"}>
            {overview?.bots.linkedin.configured ? "Configured" : "Missing"}
          </ToneBadge>
        </PanelCard>
        <PanelCard className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-900 dark:text-white">Video bot</p>
            <p className="mt-1 text-[11px] text-slate-500">Instagram + Facebook</p>
          </div>
          <ToneBadge tone={overview?.bots.video.configured ? "green" : "amber"}>
            {overview?.bots.video.configured ? "Configured" : "Missing"}
          </ToneBadge>
        </PanelCard>
      </div>

      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-[#0C121E]/60">
        {[
          { id: "calendar" as const, label: "Calendar", icon: CalendarDays },
          { id: "series" as const, label: "Series", icon: ListChecks },
          { id: "festivals" as const, label: "Festivals", icon: PartyPopper },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
              tab === id
                ? "bg-white text-indigo-700 shadow-sm dark:bg-[#111726] dark:text-indigo-300"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white",
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === "calendar" && (
        <PanelCard>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Content calendar</h3>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                Generation starts 3 days before. Push unlocks on the publish date and time.
              </p>
            </div>
            <button type="button" onClick={() => setDayOpen(true)} className={smallButton}>
              <Plus className="h-3 w-3" /> Add day
            </button>
          </div>

          {(filters.platform || filters.status) && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
              <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 dark:border-slate-700 dark:bg-slate-800/60">
                {filters.platform ? `platform: ${filters.platform}` : `status: ${filters.status}`}
              </span>
              <button type="button" onClick={() => setFilters({ platform: "", status: "" })} className="text-indigo-600 dark:text-indigo-300">
                clear filter
              </button>
            </div>
          )}

          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full min-w-[900px] border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-left text-[10px] uppercase tracking-widest text-slate-500 dark:border-slate-800 dark:bg-[#0C121E]/60 dark:text-slate-400">
                  {["Date", "Item", "Platforms", "Status", "Approvals", "Actions"].map((head) => (
                    <th key={head} className="px-3 py-3 font-medium">{head}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleCalendar.map((item) => (
                  <tr key={item.id} className="border-b border-slate-100 last:border-0 dark:border-slate-800/60">
                    <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-700 dark:text-slate-300">
                      {item.publishDate} <span className="text-slate-400 dark:text-slate-600">{item.publishTime}</span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-start gap-2">
                        {(item.coverPath || item.assetPath) && (
                          <a
                            href={item.assetKind === "video" ? item.assetPath || item.coverPath || "#" : item.coverPath || item.assetPath || "#"}
                            target="_blank"
                            rel="noreferrer"
                            className="relative block h-11 w-11 shrink-0 overflow-hidden rounded-md border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-black/40"
                          >
                            {item.assetKind !== "video" && (item.coverPath || item.assetPath) && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={item.coverPath || item.assetPath || ""} alt="" className="h-full w-full object-cover" />
                            )}
                          </a>
                        )}
                        <div>
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">{item.title}</p>
                          <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-500">
                            {item.kind}{item.assetKind ? ` · ${item.assetKind}` : ""}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1">
                        {(item.platforms ?? []).map((platform) => (
                          <ToneBadge key={platform} tone="slate">{platform}</ToneBadge>
                        ))}
                      </div>
                      <p className="mt-1 text-[10px] text-slate-400 dark:text-slate-500">
                        {(item.connectionIds ?? []).length > 0
                          ? `Accounts: ${(item.connectionIds ?? [])
                              .map((id) => connections.find((connection) => connection.id === id)?.name)
                              .filter(Boolean)
                              .join(", ")}`
                          : "Accounts: All"}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <ToneBadge tone={statusTone(item.status)}>{item.status.replace(/_/g, " ")}</ToneBadge>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1">
                        {(item.approvals ?? []).map((approval) => (
                          <ToneBadge
                            key={approval.bot}
                            tone={approval.status === "approved" ? "green" : approval.status === "rejected" ? "red" : "amber"}
                          >
                            {approval.bot}
                          </ToneBadge>
                        ))}
                        {(!item.approvals || item.approvals.length === 0) && (
                          <span className="text-[10px] text-slate-400 dark:text-slate-600">—</span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {["planned", "script_ready"].includes(item.status) && (
                          <button
                            type="button"
                            disabled={busy === `script-${item.id}`}
                            onClick={() => void run(`script-${item.id}`, () => api(`/calendar/${item.id}/script`, { method: "POST" }), `Script ready for ${item.title}`)}
                            className={smallButton}
                          >
                            <FileText className="h-3 w-3" /> Script
                          </button>
                        )}
                        {Boolean(item.storyboard?.script) && (
                          <button
                            type="button"
                            onClick={() => {
                              setScriptItem(item);
                              setScriptText(JSON.stringify(item.storyboard?.script, null, 2));
                              setScriptError("");
                            }}
                            className={smallButton}
                          >
                            <FileText className="h-3 w-3" /> View
                          </button>
                        )}
                        {["planned", "script_ready", "video_ready"].includes(item.status) && (
                          <button
                            type="button"
                            disabled={busy === `notify-${item.id}`}
                            onClick={() => void run(`notify-${item.id}`, () => api(`/calendar/${item.id}/notify`, { method: "POST" }), `Sent ${item.title} to Telegram`)}
                            className={smallButton}
                          >
                            <Bot className="h-3 w-3" /> Send
                          </button>
                        )}
                        {["planned", "pending_approval"].includes(item.status) && (
                          <button
                            type="button"
                            disabled={busy === `approve-${item.id}`}
                            onClick={() => void run(`approve-${item.id}`, () => api(`/calendar/${item.id}/approve`, { method: "POST" }), `Approved ${item.title}`)}
                            className={smallButton}
                          >
                            <Check className="h-3 w-3" /> Approve
                          </button>
                        )}
                        {item.status === "approved" && item.canPush && (
                          <button
                            type="button"
                            disabled={busy === `publish-${item.id}`}
                            onClick={() => void publish(item)}
                            className={smallButton}
                          >
                            <Send className="h-3 w-3" /> Push
                          </button>
                        )}
                        {item.status === "approved" && !item.canPush && (
                          <span className="text-[10px] text-slate-500">
                            Opens {item.publishDate} {item.publishTime}
                          </span>
                        )}
                        {["planned", "pending_approval", "approved"].includes(item.status) && (
                          <button
                            type="button"
                            disabled={busy === `reject-${item.id}`}
                            onClick={() => void deleteCalendar(item)}
                            className={smallButton}
                          >
                            <X className="h-3 w-3" /> Reject
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {calendar.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-3 py-10 text-center text-xs text-slate-500">
                      No calendar items yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </PanelCard>
      )}

      {tab === "series" && (
        <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
          <PanelCard>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">New topic series</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Creates one daily post per day and schedules it at 09:00.
            </p>
            <form onSubmit={createSeries} className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-500">Topic</span>
                <Input value={seriesForm.topic} onChange={(event) => setSeriesForm({ ...seriesForm, topic: event.target.value })} placeholder="HTML" required />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-[11px] text-slate-500">Days</span>
                  <Input type="number" min="1" max="365" value={seriesForm.totalDays} onChange={(event) => setSeriesForm({ ...seriesForm, totalDays: Number(event.target.value) })} />
                </label>
                <label className="block">
                  <span className="mb-1 block text-[11px] text-slate-500">Start date</span>
                  <Input type="date" value={seriesForm.startDate} onChange={(event) => setSeriesForm({ ...seriesForm, startDate: event.target.value })} />
                </label>
              </div>
              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-500">Audience</span>
                <Input value={seriesForm.audience} onChange={(event) => setSeriesForm({ ...seriesForm, audience: event.target.value })} />
              </label>
              <div>
                <span className="mb-1 block text-[11px] text-slate-500">Publish to</span>
                <AccountPicker
                  connections={connections}
                  value={seriesForm.connectionIds}
                  onChange={(next) => setSeriesForm({ ...seriesForm, connectionIds: next })}
                />
              </div>
              <Button type="submit" disabled={busy === "series-create"} className="rounded-xl bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-500">
                <Plus className="h-3.5 w-3.5" /> Create & schedule
              </Button>
            </form>
          </PanelCard>

          <PanelCard>
            <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">Series</h3>
            <div className="space-y-3">
              {series.map((item) => (
                <div key={item.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/20">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.topic}</p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {item.totalDays} days · starts {item.startDate} · {item.dayCount} scripts
                      </p>
                    </div>
                    <ToneBadge tone={statusTone(item.status)}>{item.status}</ToneBadge>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-[10px] text-slate-500">
                    <span>{item.scheduledCount} scheduled</span>
                    <span>·</span>
                    <span>{item.publishedCount} published</span>
                  </div>
                </div>
              ))}
              {series.length === 0 && <p className="py-8 text-center text-xs text-slate-500">No series yet.</p>}
            </div>
          </PanelCard>
        </div>
      )}

      {tab === "festivals" && (
        <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
          <PanelCard>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">New festival post</h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              One post, all three platforms. Replaces the series post for that date.
            </p>
            <form onSubmit={createFestival} className="mt-4 space-y-3">
              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-500">Date</span>
                <Input type="date" value={festivalForm.date} onChange={(event) => setFestivalForm({ ...festivalForm, date: event.target.value })} />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-500">Festival</span>
                <Input value={festivalForm.name} onChange={(event) => setFestivalForm({ ...festivalForm, name: event.target.value })} placeholder="Independence Day" required />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-500">Greeting</span>
                <Input value={festivalForm.greeting} onChange={(event) => setFestivalForm({ ...festivalForm, greeting: event.target.value })} placeholder="Happy Independence Day!" />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] text-slate-500">Hashtags (comma separated)</span>
                <Input value={festivalForm.hashtags} onChange={(event) => setFestivalForm({ ...festivalForm, hashtags: event.target.value })} placeholder="IndependenceDay, India" />
              </label>
              <div>
                <span className="mb-1 block text-[11px] text-slate-500">Publish to</span>
                <AccountPicker
                  connections={connections}
                  value={festivalForm.connectionIds}
                  onChange={(next) => setFestivalForm({ ...festivalForm, connectionIds: next })}
                />
              </div>
              <Button type="submit" disabled={busy === "festival-create"} className="rounded-xl bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-500">
                <Plus className="h-3.5 w-3.5" /> Create & schedule
              </Button>
            </form>
          </PanelCard>

          <PanelCard>
            <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">Festivals</h3>
            <div className="space-y-3">
              {festivals.map((festival) => (
                <div key={festival.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-800/20">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{festival.name}</p>
                      <p className="mt-1 text-[11px] text-slate-500">{festival.date} · {festival.region}</p>
                      <p className="mt-0.5 text-[10px] text-slate-400 dark:text-slate-500">
                        {(festival.connectionIds ?? []).length > 0
                          ? `Accounts: ${(festival.connectionIds ?? [])
                              .map((id) => connections.find((connection) => connection.id === id)?.name)
                              .filter(Boolean)
                              .join(", ")}`
                          : "Accounts: All"}
                      </p>
                    </div>
                    <ToneBadge tone="blue">All platforms</ToneBadge>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-600 dark:text-slate-400">{festival.greeting}</p>
                </div>
              ))}
              {festivals.length === 0 && <p className="py-8 text-center text-xs text-slate-500">No festivals yet.</p>}
            </div>
          </PanelCard>
        </div>
      )}

      {dayOpen && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
          <div className="mt-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-[#111726]">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Add a day</h3>
              <button type="button" onClick={() => setDayOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-[11px] text-slate-500">Date
                <input type="date" value={dayForm.date} onChange={(event) => setDayForm({ ...dayForm, date: event.target.value })} className={inputClass} />
              </label>
              <label className="text-[11px] text-slate-500">Time
                <input type="time" value={dayForm.time} onChange={(event) => setDayForm({ ...dayForm, time: event.target.value })} className={inputClass} />
              </label>
            </div>
            <label className="mt-3 block text-[11px] text-slate-500">Title
              <input value={dayForm.title} onChange={(event) => setDayForm({ ...dayForm, title: event.target.value })} placeholder="Day 8 · Tokens" className={inputClass} />
            </label>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-[11px] text-slate-500">Day number
                <input type="number" min="1" value={dayForm.day} onChange={(event) => setDayForm({ ...dayForm, day: event.target.value })} placeholder="8" className={inputClass} />
              </label>
              <label className="text-[11px] text-slate-500">Asset kind
                <select value={dayForm.assetKind} onChange={(event) => setDayForm({ ...dayForm, assetKind: event.target.value })} className={inputClass}>
                  <option value="image">image (LinkedIn card)</option>
                  <option value="video">video (Reel)</option>
                </select>
              </label>
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-600 dark:text-slate-300">
              {["linkedin", "instagram", "facebook", "youtube"].map((platform) => (
                <label key={platform} className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={dayForm.platforms.includes(platform)}
                    onChange={(event) =>
                      setDayForm({
                        ...dayForm,
                        platforms: event.target.checked
                          ? [...dayForm.platforms, platform]
                          : dayForm.platforms.filter((value) => value !== platform),
                      })
                    }
                  />
                  {platform}
                </label>
              ))}
            </div>
            <div className="mt-3">
              <span className="mb-1 block text-[11px] text-slate-500">Publish to</span>
              <AccountPicker
                connections={connections}
                value={dayForm.connectionIds}
                onChange={(next) => setDayForm({ ...dayForm, connectionIds: next })}
              />
            </div>
            <label className="mt-3 block text-[11px] text-slate-500">Asset URL (optional)
              <input value={dayForm.assetPath} onChange={(event) => setDayForm({ ...dayForm, assetPath: event.target.value })} placeholder="https://…/video.mp4 or image.jpg" className={inputClass} />
            </label>
            <label className="mt-3 block text-[11px] text-slate-500">Caption
              <textarea rows={4} value={dayForm.caption} onChange={(event) => setDayForm({ ...dayForm, caption: event.target.value })} className={inputClass} />
            </label>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setDayOpen(false)} className={smallButton}>Cancel</button>
              <Button type="button" disabled={busy === "create-day"} onClick={() => void createDay()} className="rounded-xl bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-500">
                <Plus className="h-3.5 w-3.5" /> Create day
              </Button>
            </div>
          </div>
        </div>
      )}

      {scriptItem && (
        <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
          <div className="mt-10 w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-[#111726]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Script · {scriptItem.title}</h3>
              <button type="button" onClick={() => setScriptItem(null)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-2 text-[11px] text-slate-500">
              Edit narration, screen labels, requests and points. JSON must keep 6 scenes: hook, problem, mechanism, client_server, rules, cta.
            </p>
            <textarea
              value={scriptText}
              onChange={(event) => setScriptText(event.target.value)}
              rows={20}
              spellCheck={false}
              className={cn(inputClass, "font-mono text-[11px] leading-relaxed")}
            />
            {scriptError && <p className="mt-2 text-[11px] text-destructive">{scriptError}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setScriptItem(null)} className={smallButton}>Cancel</button>
              <Button type="button" disabled={busy === `save-script-${scriptItem.id}`} onClick={() => void saveScript()} className="rounded-xl bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-500">
                <Check className="h-3.5 w-3.5" /> Save script
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
