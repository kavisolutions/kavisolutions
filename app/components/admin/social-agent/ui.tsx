/* eslint-disable @next/next/no-img-element */
"use client";

import { ExternalLink } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import type { Account, MediaItem, PostResult, PostRow } from "./types";

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#111726]">
      <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
    </div>
  );
}

const STATUS_TONES: Record<string, string> = {
  published: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
  failed: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
  partial: "border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-500/30 dark:bg-orange-500/10 dark:text-orange-300",
  pending_approval: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
  drafted: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300",
  planned: "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300",
  skipped: "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400",
  missed: "border-orange-200 bg-orange-50 text-orange-700 dark:border-orange-500/30 dark:bg-orange-500/10 dark:text-orange-300",
  rejected: "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
  publishing: "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300",
};

const STATUS_LABELS: Record<string, string> = {
  pending_approval: "Pending approval",
  published: "Published",
  failed: "Failed",
  partial: "Partial",
  drafted: "Draft ready",
  planned: "Planned",
  skipped: "Skipped",
  missed: "Missed",
  rejected: "Rejected",
  publishing: "Publishing",
};

export function statusLabel(status: string) {
  return STATUS_LABELS[status] ?? String(status || "unknown").replace(/_/g, " ");
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "whitespace-nowrap px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
        STATUS_TONES[status] ??
          "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400",
      )}
    >
      {statusLabel(status)}
    </Badge>
  );
}

export function ConnectionCard({
  label,
  account,
  detail,
  optional = false,
  action,
}: {
  label: string;
  account?: Account | null;
  detail?: string;
  optional?: boolean;
  action?: React.ReactNode;
}) {
  const connected = Boolean(account);
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#111726]">
      <div className="flex items-start gap-2.5">
        <span
          className={cn(
            "mt-1.5 h-2 w-2 shrink-0 rounded-full",
            connected
              ? "bg-emerald-500"
              : optional
                ? "bg-amber-500"
                : "bg-rose-500",
          )}
        />
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-900 dark:text-white">{label}</p>
          <p className="mt-0.5 truncate text-[11px] text-slate-600 dark:text-slate-400">
            {connected ? account?.accountName || account?.accountId : "Not connected"}
          </p>
          {connected && account?.accountId && (
            <p className="mt-0.5 truncate text-[10px] text-slate-500 dark:text-slate-500">
              {account.accountId}
            </p>
          )}
          {detail && <p className="mt-1 text-[10px] text-slate-500 dark:text-slate-500">{detail}</p>}
          {action && <div className="mt-2">{action}</div>}
        </div>
      </div>
    </div>
  );
}

export function formatDate(ms: number | null | undefined) {
  if (!ms) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(ms));
}

export function daysLeft(ms: number | null | undefined) {
  if (!ms) return "";
  const days = Math.floor((ms - Date.now()) / 86400000);
  if (days < 0) return "expired";
  return `${days} day${days === 1 ? "" : "s"} left`;
}

function publicMediaUrl(mediaBaseUrl: string, path: string | null) {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return `${String(mediaBaseUrl || "").replace(/\/$/, "")}/${path.replace(/^\//, "")}`;
}

export function Thumb({
  mediaBaseUrl,
  path,
  media,
}: {
  mediaBaseUrl: string;
  path: string | null;
  media?: MediaItem;
}) {
  const url = media
    ? `/api/admin/social/media/${media.id}/image?v=${media.updatedAt}`
    : publicMediaUrl(mediaBaseUrl, path);
  if (!url) {
    return (
      <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-dashed border-slate-200 text-[9px] text-slate-400 dark:border-slate-700 dark:text-slate-600">
        none
      </div>
    );
  }
  return (
    <img
      src={url}
      alt=""
      loading="lazy"
      className="h-11 w-11 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
    />
  );
}

function ResultChips({ results }: { results: PostResult[] }) {
  if (!results.length) return <span className="text-xs text-slate-400 dark:text-slate-600">—</span>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {results.map((result) => {
        const ok = result.status === "published";
        return (
          <span
            key={result.id}
            title={result.external_id || result.error || ""}
            className={cn(
              "inline-flex max-w-[260px] items-center gap-1 rounded-md border px-1.5 py-1 text-[10px]",
              ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/5 dark:text-emerald-300"
                : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/5 dark:text-rose-300",
            )}
          >
            <span className="truncate">
              {result.platform}
              {result.account_name ? ` · ${result.account_name}` : ""}: {ok ? "ok" : result.error || "failed"}
            </span>
            {ok && result.url && (
              <a href={result.url} target="_blank" rel="noopener noreferrer" className="shrink-0">
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </span>
        );
      })}
    </div>
  );
}

export function shorten(text: string, max = 120) {
  const value = String(text || "");
  return value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;
}

function Caption({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <details className="mt-1.5">
      <summary className="cursor-pointer text-[10px] text-slate-500 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-300">
        Caption
      </summary>
      <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3 font-sans text-[11px] leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-[#0B101B] dark:text-slate-300">
        {text}
      </pre>
    </details>
  );
}

export function Empty({ children = "Nothing here yet." }: { children?: React.ReactNode }) {
  return (
    <p className="py-10 text-center text-xs text-slate-500 dark:text-slate-400">{children}</p>
  );
}

function TargetBadges({ targets }: { targets: string }) {
  return (
    <div className="flex flex-wrap gap-1">
      {String(targets || "")
        .split(",")
        .filter(Boolean)
        .map((target) => (
          <Badge
            key={target}
            variant="outline"
            className="border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] capitalize text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300"
          >
            {target}
          </Badge>
        ))}
    </div>
  );
}

export function PostTable({
  posts,
  results,
  mediaBaseUrl,
  mediaById,
  empty = "Nothing published yet.",
}: {
  posts: PostRow[];
  results: PostResult[];
  mediaBaseUrl: string;
  mediaById: Map<number, MediaItem>;
  empty?: string;
}) {
  if (!posts.length) return <Empty>{empty}</Empty>;

  const byPost = new Map<number, PostResult[]>();
  for (const result of results || []) {
    if (!byPost.has(result.post_id)) byPost.set(result.post_id, []);
    byPost.get(result.post_id)!.push(result);
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
      <table className="w-full min-w-[760px] border-collapse">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-left text-[10px] uppercase tracking-widest text-slate-500 dark:border-slate-800 dark:bg-[#0C121E]/60 dark:text-slate-400">
            <th className="px-3 py-3 font-medium">Image</th>
            <th className="px-3 py-3 font-medium">Post</th>
            <th className="px-3 py-3 font-medium">Targets</th>
            <th className="px-3 py-3 font-medium">Status</th>
            <th className="px-3 py-3 font-medium">Date</th>
            <th className="px-3 py-3 font-medium">Results</th>
          </tr>
        </thead>
        <tbody>
          {posts.map((post) => (
            <tr
              key={post.id}
              className="border-b border-slate-100 last:border-b-0 dark:border-slate-800/60"
            >
              <td className="px-3 py-3 align-top">
                <Thumb
                  mediaBaseUrl={mediaBaseUrl}
                  path={post.image_path}
                  media={mediaById.get(post.id)}
                />
              </td>
              <td className="px-3 py-3 align-top">
                <p className="text-xs font-semibold text-slate-900 dark:text-white" title={post.topic}>
                  #{post.id} · {shorten(post.topic)}
                </p>
                <Caption text={post.caption} />
              </td>
              <td className="px-3 py-3 align-top">
                <TargetBadges targets={post.targets} />
              </td>
              <td className="px-3 py-3 align-top">
                <StatusBadge status={post.status} />
              </td>
              <td className="whitespace-nowrap px-3 py-3 align-top text-[11px] text-slate-500 dark:text-slate-400">
                {formatDate(post.published_at || post.created_at)}
              </td>
              <td className="px-3 py-3 align-top">
                <ResultChips results={byPost.get(post.id) || []} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PendingTable({
  posts,
  mediaBaseUrl,
  mediaById,
  onPublish,
  onDelete,
  onReject,
  busyId = null,
  empty = "No drafts waiting for approval.",
}: {
  posts: PostRow[];
  mediaBaseUrl: string;
  mediaById: Map<number, MediaItem>;
  onPublish: (post: PostRow) => void;
  onDelete: (post: PostRow) => void;
  onReject: (post: PostRow) => void;
  busyId?: number | null;
  empty?: string;
}) {
  if (!posts.length) return <Empty>{empty}</Empty>;

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
      <table className="w-full min-w-[720px] border-collapse">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-left text-[10px] uppercase tracking-widest text-slate-500 dark:border-slate-800 dark:bg-[#0C121E]/60 dark:text-slate-400">
            <th className="px-3 py-3 font-medium">Image</th>
            <th className="px-3 py-3 font-medium">Draft</th>
            <th className="px-3 py-3 font-medium">Targets</th>
            <th className="px-3 py-3 font-medium">Created</th>
            <th className="px-3 py-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {posts.map((post) => {
            const busy = busyId === post.id;
            return (
              <tr
                key={post.id}
                className="border-b border-slate-100 last:border-b-0 dark:border-slate-800/60"
              >
                <td className="px-3 py-3 align-top">
                  <Thumb
                    mediaBaseUrl={mediaBaseUrl}
                    path={post.image_path}
                    media={mediaById.get(post.id)}
                  />
                </td>
                <td className="px-3 py-3 align-top">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white" title={post.topic}>
                    #{post.id} · {shorten(post.topic)}
                  </p>
                  <Caption text={post.caption} />
                </td>
                <td className="px-3 py-3 align-top">
                  <TargetBadges targets={post.targets} />
                </td>
                <td className="whitespace-nowrap px-3 py-3 align-top text-[11px] text-slate-500 dark:text-slate-400">
                  {formatDate(post.created_at)}
                </td>
                <td className="px-3 py-3 align-top">
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onPublish(post)}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[10px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20"
                    >
                      Publish
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onDelete(post)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onReject(post)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Reject
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
