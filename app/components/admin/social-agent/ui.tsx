/* eslint-disable @next/next/no-img-element */
"use client";

import * as React from "react";
import {
  ChevronRight,
  ExternalLink,
  ImageOff,
  Inbox,
  MessageSquareText,
  Send,
  Trash2,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

import type { Account, MediaItem, PostResult, PostRow } from "./types";

export const socialInputClass =
  "h-10 w-full rounded-xl border border-slate-200/90 bg-slate-50/75 px-3 text-xs text-slate-900 shadow-xs transition-all placeholder:text-slate-400 hover:border-slate-300 hover:bg-white focus-visible:border-indigo-500 focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/20 focus-visible:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700/80 dark:bg-[#0A101B]/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:hover:bg-[#0E1626] dark:focus-visible:border-indigo-400 dark:focus-visible:bg-[#0E1626] dark:focus-visible:ring-indigo-400/20 [color-scheme:light] dark:[color-scheme:dark]";

export function SocialInput({
  icon: Icon,
  rightElement,
  className,
  containerClassName,
  ...props
}: React.ComponentProps<"input"> & {
  icon?: LucideIcon;
  rightElement?: React.ReactNode;
  containerClassName?: string;
}) {
  if (!Icon && !rightElement) {
    return <Input className={cn(socialInputClass, className)} {...props} />;
  }

  return (
    <div className={cn("group/input relative flex items-center", containerClassName)}>
      {Icon && (
        <Icon className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-slate-400 transition-colors group-focus-within/input:text-indigo-500 dark:text-slate-500 dark:group-focus-within/input:text-indigo-400" />
      )}
      <Input
        className={cn(
          socialInputClass,
          Icon && "pl-9",
          rightElement && "pr-9",
          className,
        )}
        {...props}
      />
      {rightElement && (
        <div className="absolute right-2 flex items-center">{rightElement}</div>
      )}
    </div>
  );
}

export type BrandKey = "facebook" | "instagram" | "linkedin" | "youtube";

export function BrandGlyph({ brand, className }: { brand: BrandKey; className?: string }) {
  if (brand === "facebook") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
        <path d="M24 12.073C24 5.446 18.627 0 12 0S0 5.446 0 12.073C0 18.062 4.388 23.026 10.125 23.926v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.026 24 18.062 24 12.073z" />
      </svg>
    );
  }
  if (brand === "instagram") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (brand === "linkedin") {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.225 0z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

export const BRAND: Record<
  BrandKey,
  {
    tile: string;
    card: string;
    glow: string;
    watermark: string;
  }
> = {
  facebook: {
    tile: "bg-[#1877F2]",
    card: "dark:from-[#0C1A31] dark:via-[#0A1425] dark:to-[#091019]",
    glow: "dark:border-blue-500/20",
    watermark: "text-[#1877F2]",
  },
  instagram: {
    tile: "bg-gradient-to-br from-[#F58529] via-[#DD2A7B] to-[#8134AF]",
    card: "dark:from-[#241227] dark:via-[#1B101F] dark:to-[#120B15]",
    glow: "dark:border-pink-500/20",
    watermark: "text-[#DD2A7B]",
  },
  linkedin: {
    tile: "bg-[#0A66C2]",
    card: "dark:from-[#0A1B33] dark:via-[#091526] dark:to-[#08101C]",
    glow: "dark:border-sky-500/20",
    watermark: "text-[#0A66C2]",
  },
  youtube: {
    tile: "bg-[#FF0033]",
    card: "dark:from-[#2A0E16] dark:via-[#1E0B11] dark:to-[#13070B]",
    glow: "dark:border-rose-500/20",
    watermark: "text-[#FF0033]",
  },
};

export type StatTone = "indigo" | "emerald" | "amber" | "rose" | "sky";

const STAT_TONES: Record<
  StatTone,
  { iconBox: string; glow: string; value: string }
> = {
  indigo: {
    iconBox:
      "border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-400",
    glow: "#6366f1",
    value: "text-slate-900 dark:text-white",
  },
  emerald: {
    iconBox:
      "border-emerald-200/80 bg-emerald-50 text-emerald-600 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-400",
    glow: "#10b981",
    value: "text-slate-900 dark:text-white",
  },
  amber: {
    iconBox:
      "border-amber-200/80 bg-amber-50 text-amber-600 dark:border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-400",
    glow: "#f59e0b",
    value: "text-slate-900 dark:text-white",
  },
  rose: {
    iconBox:
      "border-rose-200/80 bg-rose-50 text-rose-600 dark:border-rose-500/25 dark:bg-rose-500/15 dark:text-rose-400",
    glow: "#f43f5e",
    value: "text-slate-900 dark:text-white",
  },
  sky: {
    iconBox:
      "border-sky-200/80 bg-sky-50 text-sky-600 dark:border-sky-500/25 dark:bg-sky-500/15 dark:text-sky-400",
    glow: "#0ea5e9",
    value: "text-slate-900 dark:text-white",
  },
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "indigo",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: LucideIcon;
  tone?: StatTone;
}) {
  const palette = STAT_TONES[tone];
  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition-all hover:border-slate-300 dark:border-slate-800/90 dark:bg-[#111726]/95 dark:shadow-lg dark:shadow-black/20 dark:hover:border-slate-700">
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            {label}
          </p>
          <p className={cn("mt-1.5 text-2xl font-bold tracking-tight", palette.value)}>{value}</p>
          {hint && <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">{hint}</p>}
        </div>
        {Icon && (
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border shadow-xs transition-transform group-hover:scale-105",
              palette.iconBox,
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      <div
        className="pointer-events-none absolute -bottom-6 -right-6 h-20 w-20 rounded-full opacity-10 blur-2xl transition-opacity group-hover:opacity-20"
        style={{ backgroundColor: palette.glow }}
      />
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
        "whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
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
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 text-slate-400 dark:border-slate-700/80 dark:bg-slate-800/40 dark:text-slate-500">
        <ImageOff className="h-4 w-4" />
      </div>
    );
  }
  return (
    <img
      src={url}
      alt=""
      loading="lazy"
      className="h-12 w-12 rounded-xl border border-slate-200/90 object-cover shadow-xs dark:border-slate-700/80"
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
              "inline-flex max-w-[260px] items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-medium",
              ok
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-300"
                : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300",
            )}
          >
            <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", ok ? "bg-emerald-500" : "bg-rose-500")} />
            <span className="truncate">
              {result.platform}
              {result.account_name ? ` · ${result.account_name}` : ""}: {ok ? "ok" : result.error || "failed"}
            </span>
            {ok && result.url && (
              <a
                href={result.url}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 rounded p-0.5 hover:bg-black/5 dark:hover:bg-white/10"
              >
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
    <details className="group/cap mt-2">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-100 dark:border-slate-700/80 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:bg-slate-800">
        <MessageSquareText className="h-3 w-3 text-indigo-500 dark:text-indigo-400" />
        <span>View caption</span>
        <ChevronRight className="h-3 w-3 transition-transform group-open/cap:rotate-90" />
      </summary>
      <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-200/90 bg-slate-50/90 p-3 font-sans text-[11px] leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#0A101B] dark:text-slate-300">
        {text}
      </pre>
    </details>
  );
}

export function Empty({
  children = "Nothing here yet.",
  icon: Icon = Inbox,
}: {
  children?: React.ReactNode;
  icon?: LucideIcon;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-10 text-center dark:border-slate-800 dark:bg-[#0B101B]/40">
      <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-400 shadow-xs dark:border-slate-800 dark:bg-[#111726] dark:text-slate-500">
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{children}</p>
    </div>
  );
}

const TARGET_TONES: Record<string, string> = {
  facebook: "border-blue-200/80 bg-blue-50 text-blue-700 dark:border-blue-500/25 dark:bg-blue-500/10 dark:text-blue-300",
  instagram: "border-pink-200/80 bg-pink-50 text-pink-700 dark:border-pink-500/25 dark:bg-pink-500/10 dark:text-pink-300",
  linkedin: "border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-500/25 dark:bg-sky-500/10 dark:text-sky-300",
  youtube: "border-rose-200/80 bg-rose-50 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300",
};

function TargetBadges({ targets }: { targets: string }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {String(targets || "")
        .split(",")
        .filter(Boolean)
        .map((raw) => {
          const target = raw.trim().toLowerCase();
          return (
            <Badge
              key={target}
              variant="outline"
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[10px] font-semibold capitalize",
                TARGET_TONES[target] ??
                  "border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300",
              )}
            >
              {target}
            </Badge>
          );
        })}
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
    <div className="overflow-x-auto rounded-2xl border border-slate-200/90 dark:border-slate-800">
      <table className="w-full min-w-[760px] border-collapse">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/90 text-left text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:border-slate-800 dark:bg-[#0C121E]/80 dark:text-slate-400">
            <th className="px-4 py-3.5">Image</th>
            <th className="px-4 py-3.5">Post</th>
            <th className="px-4 py-3.5">Targets</th>
            <th className="px-4 py-3.5">Status</th>
            <th className="px-4 py-3.5">Date</th>
            <th className="px-4 py-3.5">Results</th>
          </tr>
        </thead>
        <tbody>
          {posts.map((post) => (
            <tr
              key={post.id}
              className="border-b border-slate-100 transition-colors last:border-b-0 hover:bg-slate-50/70 dark:border-slate-800/60 dark:hover:bg-white/[0.02]"
            >
              <td className="px-4 py-3.5 align-top">
                <Thumb
                  mediaBaseUrl={mediaBaseUrl}
                  path={post.image_path}
                  media={mediaById.get(post.id)}
                />
              </td>
              <td className="px-4 py-3.5 align-top">
                <p className="text-xs font-semibold text-slate-900 dark:text-white" title={post.topic}>
                  <span className="mr-1.5 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    #{post.id}
                  </span>
                  {shorten(post.topic)}
                </p>
                <Caption text={post.caption} />
              </td>
              <td className="px-4 py-3.5 align-top">
                <TargetBadges targets={post.targets} />
              </td>
              <td className="px-4 py-3.5 align-top">
                <StatusBadge status={post.status} />
              </td>
              <td className="whitespace-nowrap px-4 py-3.5 align-top text-[11px] text-slate-500 dark:text-slate-400">
                {formatDate(post.published_at || post.created_at)}
              </td>
              <td className="px-4 py-3.5 align-top">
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
    <div className="overflow-x-auto rounded-2xl border border-slate-200/90 dark:border-slate-800">
      <table className="w-full min-w-[720px] border-collapse">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/90 text-left text-[10px] font-semibold uppercase tracking-widest text-slate-500 dark:border-slate-800 dark:bg-[#0C121E]/80 dark:text-slate-400">
            <th className="px-4 py-3.5">Image</th>
            <th className="px-4 py-3.5">Draft</th>
            <th className="px-4 py-3.5">Targets</th>
            <th className="px-4 py-3.5">Created</th>
            <th className="px-4 py-3.5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {posts.map((post) => {
            const busy = busyId === post.id;
            return (
              <tr
                key={post.id}
                className="border-b border-slate-100 transition-colors last:border-b-0 hover:bg-slate-50/70 dark:border-slate-800/60 dark:hover:bg-white/[0.02]"
              >
                <td className="px-4 py-3.5 align-top">
                  <Thumb
                    mediaBaseUrl={mediaBaseUrl}
                    path={post.image_path}
                    media={mediaById.get(post.id)}
                  />
                </td>
                <td className="px-4 py-3.5 align-top">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white" title={post.topic}>
                    <span className="mr-1.5 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      #{post.id}
                    </span>
                    {shorten(post.topic)}
                  </p>
                  <Caption text={post.caption} />
                </td>
                <td className="px-4 py-3.5 align-top">
                  <TargetBadges targets={post.targets} />
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 align-top text-[11px] text-slate-500 dark:text-slate-400">
                  {formatDate(post.created_at)}
                </td>
                <td className="px-4 py-3.5 align-top">
                  <div className="flex flex-wrap justify-end gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onPublish(post)}
                      className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs transition-all hover:opacity-90 disabled:opacity-50"
                    >
                      <Send className="h-3 w-3" />
                      Publish
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onReject(post)}
                      className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-700 transition-colors hover:bg-amber-100 disabled:opacity-50 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20"
                    >
                      <XCircle className="h-3 w-3" />
                      Reject
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onDelete(post)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-rose-500/30 dark:hover:bg-rose-500/10 dark:hover:text-rose-300"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete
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
