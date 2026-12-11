"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Briefcase,
  Camera,
  LayoutDashboard,
  ListChecks,
  Loader2,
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
  { key: "linkedin", label: "LinkedIn", icon: Briefcase },
  { key: "youtube", label: "YouTube", icon: Video },
];

function ConnectionPill({ state }: { state: AgentState | null }) {
  let label = "Setup needed";
  let tone =
    "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300";

  if (state?.setup.facebook && state?.setup.instagram) {
    label = "Instagram connected";
    tone =
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300";
  } else if (state?.settings.appId && state?.settings.secretSet) {
    label = "Ready to connect";
    tone =
      "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300";
  }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-3 py-1 text-[11px] font-semibold",
        tone,
      )}
    >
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
      <div className="flex min-h-[320px] items-center justify-center gap-2 text-sm text-slate-500 dark:text-slate-400">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading social agent...
      </div>
    );
  }

  if (!state) {
    const notConfigured = /not configured/i.test(error);
    return (
      <Card className="rounded-2xl border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111726]">
        <CardHeader>
          <CardTitle className="text-lg font-bold text-slate-900 dark:text-white">
            {notConfigured ? "Connect the social agent" : "Social agent unavailable"}
          </CardTitle>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {notConfigured
              ? "The sidecar is not configured on this API instance. Add these to the backend environment, then restart:"
              : error || "Could not load the social agent."}
          </p>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {notConfigured ? (
            <>
              <pre className="overflow-x-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 dark:border-slate-800 dark:bg-[#0B101B]/80 dark:text-slate-300">
{`SOCIAL_AGENT_URL=http://127.0.0.1:3300
SOCIAL_AGENT_ADMIN_TOKEN=<same value as ADMIN_TOKEN in social-agent/.env>`}
              </pre>
              <p className="text-slate-500 dark:text-slate-400">
                Then set up Google Drive access and the image scheduler in{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-indigo-600 dark:bg-slate-800 dark:text-indigo-300">
                  social-agent/.env
                </code>
                . See{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-indigo-600 dark:bg-slate-800 dark:text-indigo-300">
                  docs/social-agent.md
                </code>
                .
              </p>
            </>
          ) : (
            <Button
              type="button"
              onClick={() => void refresh()}
              className="rounded-xl bg-indigo-600 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
              Retry
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-400 dark:ring-indigo-500/25">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-bold leading-tight text-slate-900 dark:text-white">
                Social Agent
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Connect accounts, manage the calendar and review everything that was published.
              </p>
            </div>
          </div>
          <ConnectionPill state={state} />
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refresh()}
          disabled={refreshing}
          className="rounded-xl border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
          Refresh
        </Button>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-[#0C121E]/60">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
              tab === key
                ? "bg-white text-indigo-700 shadow-sm dark:bg-[#111726] dark:text-indigo-300"
                : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white",
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <OverviewTab state={state} refresh={refresh} onOpenQueue={() => setTab("queue")} />
      )}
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
      {tab === "linkedin" && (
        <PlatformTab
          state={state}
          platform="linkedin"
          title="LinkedIn"
          connectPlatform="linkedin"
          description="LinkedIn publishing uses the LinkedIn REST API. Credentials come from the social agent's environment, while account status and posts are shown here."
          notes={[
            "The social agent token expires after about 60 days; reconnect when it expires.",
            "LinkedIn supports text and single-image posts through this integration.",
            "Profile editing is not available through the API.",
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
