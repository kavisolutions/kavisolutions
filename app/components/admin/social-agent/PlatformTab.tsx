"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  History,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import { cn } from "@/lib/utils";

import type { AgentState, PostRow } from "./types";
import {
  BRAND,
  BrandGlyph,
  type BrandKey,
  daysLeft,
  PendingTable,
  PostTable,
  StatCard,
} from "./ui";

export function PlatformTab({
  state,
  platform,
  title,
  connectPlatform,
  description,
  notes = [],
  refresh,
}: {
  state: AgentState;
  platform: BrandKey;
  title: string;
  connectPlatform: string;
  description: string;
  notes?: string[];
  refresh: () => Promise<void>;
}) {
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const accounts = state.accounts.filter((item) => item.platform === platform);
  const brandStyle = BRAND[platform];

  const pending = useMemo(
    () =>
      state.posts.pending.filter((post) =>
        String(post.targets || "")
          .split(",")
          .map((value) => value.trim())
          .includes(platform),
      ),
    [state.posts.pending, platform],
  );
  const history = useMemo(
    () =>
      state.posts.history.filter((post) =>
        String(post.targets || "")
          .split(",")
          .map((value) => value.trim())
          .includes(platform),
      ),
    [state.posts.history, platform],
  );
  const results = useMemo(
    () => state.posts.results.filter((result) => result.platform === platform),
    [state.posts.results, platform],
  );
  const mediaById = useMemo(
    () =>
      new Map(
        state.media.items
          .filter((item) => item.postId)
          .map((item) => [item.postId as number, item]),
      ),
    [state.media.items],
  );

  const published = history.filter((post) => post.status === "published").length;
  const failed = history.filter((post) => post.status === "failed" || post.status === "partial").length;
  const connectUrl = `${String(state.baseUrl || "").replace(/\/$/, "")}/auth/${connectPlatform}`;

  const publish = async (post: PostRow) => {
    const confirmed = await confirmDialog({
      title: `Publish draft #${post.id}?`,
      description: `This posts publicly to ${post.targets} now.`,
      confirmLabel: "Publish now",
      tone: "danger",
    });
    if (!confirmed) return;
    setBusyId(post.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/social/publish/${post.id}`, {
        method: "POST",
        credentials: "include",
      });
      const data = (await response.json().catch(() => null)) as
        | { outcomes?: Array<{ platform: string; ok: boolean; error?: string }>; error?: string }
        | null;
      if (!response.ok) throw new Error(data?.error || "Could not publish");
      const outcomes = data?.outcomes || [];
      setMessage(
        outcomes
          .map((outcome) => `${outcome.platform}: ${outcome.ok ? "published" : outcome.error || "failed"}`)
          .join(" · "),
      );
      await refresh();
    } catch (publishError) {
      setError(publishError instanceof Error ? publishError.message : String(publishError));
    } finally {
      setBusyId(null);
    }
  };

  const deletePost = async (post: PostRow) => {
    const confirmed = await confirmDialog({
      title: `Delete draft #${post.id}?`,
      description: "This removes the draft permanently and frees its calendar image.",
      confirmLabel: "Delete draft",
      tone: "danger",
    });
    if (!confirmed) return;
    setBusyId(post.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/social/posts/${post.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) throw new Error(data?.error || "Could not delete");
      setMessage(`Draft #${post.id} deleted.`);
      await refresh();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : String(deleteError));
    } finally {
      setBusyId(null);
    }
  };

  const reject = async (post: PostRow) => {
    const confirmed = await confirmDialog({
      title: `Reject draft #${post.id}?`,
      description: "The draft stays in history as rejected and is not published.",
      confirmLabel: "Reject draft",
      tone: "danger",
    });
    if (!confirmed) return;
    setBusyId(post.id);
    setError("");
    setMessage("");
    try {
      const response = await fetch(`/api/admin/social/reject/${post.id}`, {
        method: "POST",
        credentials: "include",
      });
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) throw new Error(data?.error || "Could not reject");
      setMessage(`Draft #${post.id} rejected.`);
      await refresh();
    } catch (rejectError) {
      setError(rejectError instanceof Error ? rejectError.message : String(rejectError));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <Card
        className={cn(
          "relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-gradient-to-br",
          brandStyle.card,
          brandStyle.glow,
        )}
      >
        <BrandGlyph
          brand={platform}
          className={cn(
            "pointer-events-none absolute -right-6 -top-6 h-40 w-40 opacity-[0.06]",
            brandStyle.watermark,
          )}
        />
        <CardContent className="relative p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <span
                className={cn(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-lg",
                  brandStyle.tile,
                )}
              >
                <BrandGlyph brand={platform} className="h-5 w-5" />
              </span>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                      accounts.length > 0
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                        : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
                    )}
                  >
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        accounts.length > 0 ? "bg-emerald-500" : "bg-rose-500",
                      )}
                    />
                    {accounts.length > 0
                      ? `${accounts.length} account${accounts.length === 1 ? "" : "s"}`
                      : "Not connected"}
                  </span>
                </div>
                <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  {description}
                </p>
              </div>
            </div>
            <a
              href={connectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 transition-opacity hover:opacity-90"
            >
              {accounts.length ? "Add / reconnect" : "Connect"}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="mt-5">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              Connected channels
            </p>
            {accounts.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {accounts.map((item) => {
                  const expiry = daysLeft(item.expiresAt);
                  const expired = expiry === "expired";
                  return (
                    <div
                      key={item.id ?? `${item.platform}:${item.accountId}`}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-slate-50/90 px-3 py-2 text-xs dark:border-white/10 dark:bg-white/[0.04]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500 dark:text-emerald-400" />
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {item.accountName || item.accountId}
                      </span>
                      {expiry && (
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                            expired
                              ? "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
                              : "bg-slate-200/70 text-slate-600 dark:bg-white/10 dark:text-slate-300",
                          )}
                        >
                          {expiry}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-3 py-2 text-xs text-slate-500 dark:border-white/15 dark:bg-white/[0.02] dark:text-slate-400">
                No {title} channels connected yet. Connect from Overview → Accounts or click Connect above.
              </div>
            )}
          </div>

          {notes.length > 0 && (
            <ul className="mt-5 space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-white/10 dark:bg-black/20">
              {notes.map((note) => (
                <li
                  key={note}
                  className="flex gap-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                  {note}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {(error || message) && (
        <div
          className={cn(
            "flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium",
            error
              ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
              : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
          )}
        >
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error || message}</span>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Pending drafts"
          value={pending.length}
          hint="Waiting for approval"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Published"
          value={published}
          hint="All time"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Failed"
          value={failed}
          hint="Needs attention"
          icon={AlertTriangle}
          tone="rose"
        />
      </div>

      <Card className="overflow-hidden rounded-2xl border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111726]">
        <CardHeader className="gap-3 border-b border-slate-200/80 bg-slate-50/70 pb-4 dark:border-slate-800 dark:bg-[#0C121E]/60 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-200/80 bg-amber-50 text-amber-600 dark:border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-400">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <span>Pending {title} drafts</span>
                {pending.length > 0 && (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
                    {pending.length}
                  </span>
                )}
              </CardTitle>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Publishing from here goes live immediately.
              </p>
            </div>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refresh()}
            className="h-9 rounded-xl border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <PendingTable
            posts={pending}
            mediaBaseUrl={state.mediaBaseUrl}
            mediaById={mediaById}
            onPublish={(post) => void publish(post)}
            onDelete={(post) => void deletePost(post)}
            onReject={(post) => void reject(post)}
            busyId={busyId}
          />
        </CardContent>
      </Card>

      <Card className="overflow-hidden rounded-2xl border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111726]">
        <CardHeader className="border-b border-slate-200/80 bg-slate-50/70 pb-4 dark:border-slate-800 dark:bg-[#0C121E]/60">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-400">
              <History className="h-4 w-4" />
            </span>
            <div>
              <CardTitle className="text-sm font-semibold text-slate-900 dark:text-white">
                {title} history
              </CardTitle>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Published, failed and rejected posts for this platform.
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <PostTable
            posts={history}
            results={results}
            mediaBaseUrl={state.mediaBaseUrl}
            mediaById={mediaById}
            empty={`No ${title} posts yet.`}
          />
        </CardContent>
      </Card>
    </div>
  );
}
