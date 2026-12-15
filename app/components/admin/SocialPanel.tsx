"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Camera,
  LayoutDashboard,
  ListChecks,
  Loader2,
  PlugZap,
  RefreshCw,
  Send,
  Sparkles,
  Users,
  Video,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import { OverviewTab } from "./social-agent/OverviewTab";
import { PlatformTab } from "./social-agent/PlatformTab";
import { PostedTab } from "./social-agent/PostedTab";
import { QueueTab } from "./social-agent/QueueTab";
import type { AgentState, TabKey } from "./social-agent/types";

const TABS: Array<{ key: TabKey; label: string; icon: typeof LayoutDashboard }> = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "queue", label: "Queue", icon: ListChecks },
  { key: "posted", label: "Posted", icon: Send },
  { key: "facebook", label: "Facebook", icon: Users },
  { key: "instagram", label: "Instagram", icon: Camera },
  { key: "youtube", label: "YouTube", icon: Video },
];

function ConnectionPill({ state }: { state: AgentState | null }) {
  let label = "Setup needed";
  let dot = "bg-rose-500";
  let tone =
    "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300";

  if (state?.setup.facebook && state?.setup.instagram) {
    label = "Connected";
    dot = "bg-emerald-500";
    tone =
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300";
  } else if (state?.settings.appId && state?.settings.secretSet) {
    label = "Ready to connect";
    dot = "bg-amber-500";
    tone =
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300";
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold",
        tone,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", dot)} />
      {label}
    </span>
  );
}

export default function SocialPanel() {
  const [state, setState] = useState<AgentState | null>(null);
  const [tab, setTab] = useState<TabKey>("overview");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const response = await fetch("/api/admin/social/state", {
        credentials: "include",
        cache: "no-store",
      });
      const data = (await response.json().catch(() => null)) as
        | (AgentState & { error?: string; message?: string })
        | null;
      if (!response.ok) {
        throw new Error(data?.error || data?.message || "Could not load the social agent.");
      }
      setState(data);
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async loader updates state after awaits
    void load();
  }, [load]);

  const refresh = useCallback(async () => {
    await load(true);
  }, [load]);

  if (loading) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white/80 text-sm text-slate-500 dark:border-slate-800 dark:bg-[#111726]/60 dark:text-slate-400">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
          <Loader2 className="h-5 w-5 animate-spin" />
        </div>
        <span>Loading social agent...</span>
      </div>
    );
  }

  if (!state) {
    const notConfigured = /not configured/i.test(error);
    return (
      <Card className="overflow-hidden rounded-2xl border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111726]">
        <CardHeader className="border-b border-slate-200/80 bg-slate-50/70 dark:border-slate-800 dark:bg-[#0C121E]/60">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-400 dark:ring-indigo-500/25">
              <PlugZap className="h-5 w-5" />
            </span>
            <div>
              <CardTitle className="text-base font-bold text-slate-900 dark:text-white">
                {notConfigured ? "Connect the social agent" : "Social agent unavailable"}
              </CardTitle>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {notConfigured
                  ? "The sidecar is not configured on this API instance. Add these to the backend environment, then restart:"
                  : error || "Could not load the social agent."}
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 p-5 text-sm">
          {notConfigured ? (
            <>
              <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 dark:border-slate-800 dark:bg-[#0B101B]/80 dark:text-slate-300">
{`SOCIAL_AGENT_URL=http://127.0.0.1:3300
SOCIAL_AGENT_ADMIN_TOKEN=<same value as ADMIN_TOKEN in social-agent/.env>`}
              </pre>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Then set up Google Drive access and the image scheduler in{" "}
                <code className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-indigo-600 dark:bg-slate-800 dark:text-indigo-300">
                  social-agent/.env
                </code>
                . See{" "}
                <code className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] text-indigo-600 dark:bg-slate-800 dark:text-indigo-300">
                  docs/social-agent.md
                </code>
                .
              </p>
            </>
          ) : (
            <Button
              type="button"
              onClick={() => void refresh()}
              className="h-9 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-xs font-semibold text-white hover:opacity-90"
            >
              <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
              Retry
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  const tabCount = (key: TabKey): number | null => {
    if (key === "queue") return state.stats.pending > 0 ? state.stats.pending : null;
    if (key === "posted") return state.stats.published > 0 ? state.stats.published : null;
    return null;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-5 py-4 shadow-sm dark:border-slate-800 dark:bg-gradient-to-r dark:from-[#111726] dark:via-[#111726] dark:to-[#0E1628]">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold leading-tight text-slate-900 dark:text-white">
                  Social Agent
                </p>
                <ConnectionPill state={state} />
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Connect accounts, manage the calendar and review everything that was published.
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-1.5 text-[11px] font-medium text-slate-600 dark:border-slate-800 dark:bg-[#0B101B]/70 dark:text-slate-400 sm:inline-flex">
            {state.connections.length} client{state.connections.length === 1 ? "" : "s"} ·{" "}
            {state.accounts.length} channel{state.accounts.length === 1 ? "" : "s"}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refresh()}
            disabled={refreshing}
            className="h-9 rounded-xl border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
            Refresh
          </Button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-sm dark:border-slate-800 dark:bg-[#0A101B]">
        {TABS.map(({ key, label, icon: Icon }) => {
          const count = tabCount(key);
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all",
                active
                  ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/20"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-white",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
              {count !== null && (
                <span
                  className={cn(
                    "ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] font-bold",
                    active
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {tab === "overview" && <OverviewTab state={state} refresh={refresh} />}
      {tab === "queue" && <QueueTab state={state} refresh={refresh} />}
      {tab === "posted" && <PostedTab state={state} />}
      {tab === "facebook" && (
        <PlatformTab
          state={state}
          platform="facebook"
          title="Facebook"
          connectPlatform="meta"
          description="Facebook posts go to the connected Page, not a personal profile. Instagram and Facebook share the same Meta OAuth connection."
          notes={[
            "The Facebook account used during Connect must manage the Page.",
            "If multiple Pages are returned, the social agent selects the first one.",
            "Personal profile posting is not supported by the Graph API.",
          ]}
          refresh={refresh}
        />
      )}
      {tab === "instagram" && (
        <PlatformTab
          state={state}
          platform="instagram"
          title="Instagram"
          connectPlatform="meta"
          description="Instagram publishing uses the Meta Graph API. The account must be Business or Creator and linked to the Facebook Page. Every post needs an image."
          notes={[
            "Connect uses the same Facebook OAuth flow as Facebook Page publishing.",
            "If the account is not linked to a Page, the social agent will not save an Instagram account.",
            "Publishing limit is 100 API posts per rolling 24 hours.",
          ]}
          refresh={refresh}
        />
      )}
      {tab === "youtube" && (
        <PlatformTab
          state={state}
          platform="youtube"
          title="YouTube"
          connectPlatform="youtube"
          description="Connect one or more Google accounts. Each channel is stored separately and receives every scheduled video post."
          notes={[
            "YouTube requires a video asset. Image-only posts will fail for YouTube.",
            "Configure YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET on the social agent.",
            "Private or unlisted uploads stay hidden from the public until you publish them.",
          ]}
          refresh={refresh}
        />
      )}
    </div>
  );
}
