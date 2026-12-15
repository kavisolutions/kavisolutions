/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  FolderOpen,
  Image as ImageIcon,
  Link2,
  Loader2,
  PenLine,
  Play,
  RefreshCw,
  RotateCcw,
  SkipForward,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import type { AgentState, ImportJob, MediaItem, PostRow } from "./types";
import { Empty, PendingTable, SocialInput, StatCard, StatusBadge } from "./ui";

const currentMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
};

const monthRange = (month: string) => {
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year ?? 2000, monthNumber ?? 1, 0)).getUTCDate();
  return {
    from: `${month}-01`,
    to: `${month}-${String(lastDay).padStart(2, "0")}`,
  };
};

const today = () => new Date().toISOString().slice(0, 10);

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(path, {
    credentials: "include",
    ...init,
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });
  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string; message?: string | string[] })
    | null;
  if (!response.ok) {
    const message = data?.error ?? data?.message;
    throw new Error(
      Array.isArray(message) ? message.join(", ") : message ?? `Request failed (${response.status})`,
    );
  }
  return data as T;
}

function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result ?? "");
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error ?? new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

const formatBytes = (bytes: number | null) => {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

export function QueueTab({
  state,
  refresh,
}: {
  state: AgentState;
  refresh: () => Promise<void>;
}) {
  const [media, setMedia] = useState<MediaItem[]>(state.media.items);
  const [month, setMonth] = useState(currentMonth);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loadingMedia, setLoadingMedia] = useState(false);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [driveUrl, setDriveUrl] = useState("");
  const [startDate, setStartDate] = useState(today);
  const [topicHint, setTopicHint] = useState("");
  const [job, setJob] = useState<ImportJob | null>(null);
  const [startingImport, setStartingImport] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const range = useMemo(() => monthRange(month), [month]);

  const loadMedia = useCallback(async () => {
    setLoadingMedia(true);
    try {
      const query = new URLSearchParams({ from: range.from, to: range.to });
      if (statusFilter !== "all") query.set("status", statusFilter);
      const data = await api<{ items: MediaItem[] }>(
        `/api/admin/social/media?${query.toString()}`,
      );
      setMedia(data.items ?? []);
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError));
    } finally {
      setLoadingMedia(false);
    }
  }, [range.from, range.to, statusFilter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async loader updates state after awaits
    void loadMedia();
  }, [loadMedia]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 4500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (!job || job.status === "done" || job.status === "failed") return;
    const interval = window.setInterval(async () => {
      try {
        const data = await api<{ job: ImportJob }>(
          `/api/admin/social/media/import/${job.id}`,
        );
        setJob(data.job);
        if (data.job.status === "done" || data.job.status === "failed") {
          await loadMedia();
          await refresh();
          setNotice(data.job.message);
        }
      } catch (pollError) {
        setError(pollError instanceof Error ? pollError.message : String(pollError));
      }
    }, 2500);
    return () => window.clearInterval(interval);
  }, [job, loadMedia, refresh]);

  const run = async (id: number, action: () => Promise<unknown>, success: string) => {
    setBusyId(id);
    setError("");
    try {
      await action();
      await loadMedia();
      await refresh();
      setNotice(success);
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : String(actionError));
    } finally {
      setBusyId(null);
    }
  };

  const startImport = async () => {
    if (!driveUrl.trim()) return;
    setStartingImport(true);
    setError("");
    setJob(null);
    try {
      const data = await api<{ job: ImportJob }>("/api/admin/social/media/import/drive", {
        method: "POST",
        body: JSON.stringify({
          folderUrl: driveUrl.trim(),
          startDate,
          topicHint: topicHint.trim() || undefined,
        }),
      });
      setJob(data.job);
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : String(importError));
    } finally {
      setStartingImport(false);
    }
  };

  const uploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setError("");
    let uploaded = 0;

    for (const file of Array.from(files)) {
      try {
        await api("/api/admin/social/media/upload", {
          method: "POST",
          body: JSON.stringify({
            fileName: file.name,
            date: startDate,
            topicHint: topicHint.trim() || undefined,
            dataBase64: await readBase64(file),
          }),
        });
        uploaded += 1;
      } catch (uploadError) {
        setError(
          `${file.name}: ${uploadError instanceof Error ? uploadError.message : String(uploadError)}`,
        );
      }
    }

    setUploading(false);
    if (uploaded > 0) {
      await loadMedia();
      await refresh();
      setNotice(`${uploaded} image${uploaded === 1 ? "" : "s"} added`);
    }
    if (fileInput.current) fileInput.current.value = "";
  };

  const publish = async (post: PostRow) => {
    const confirmed = await confirmDialog({
      title: `Publish draft #${post.id}?`,
      description: `This posts publicly to ${post.targets} immediately.`,
      confirmLabel: "Publish now",
      tone: "danger",
    });
    if (!confirmed) return;
    setBusyId(post.id);
    setError("");
    setNotice("");
    try {
      const data = await api<{ outcomes?: Array<{ platform: string; ok: boolean; error?: string }> }>(
        `/api/admin/social/publish/${post.id}`,
        { method: "POST", body: "{}" },
      );
      const outcomes = data?.outcomes ?? [];
      setNotice(
        outcomes
          .map((outcome) => `${outcome.platform}: ${outcome.ok ? "published" : outcome.error || "failed"}`)
          .join(" · "),
      );
      await loadMedia();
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
    setNotice("");
    try {
      await api(`/api/admin/social/posts/${post.id}`, { method: "DELETE" });
      setNotice(`Draft #${post.id} deleted.`);
      await loadMedia();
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
    setNotice("");
    try {
      await api(`/api/admin/social/reject/${post.id}`, { method: "POST", body: "{}" });
      setNotice(`Draft #${post.id} rejected.`);
      await loadMedia();
      await refresh();
    } catch (rejectError) {
      setError(rejectError instanceof Error ? rejectError.message : String(rejectError));
    } finally {
      setBusyId(null);
    }
  };

  const jobProgress =
    job && job.total > 0 ? Math.min(100, Math.round((job.processed / job.total) * 100)) : 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Scheduled images"
          value={state.stats.planned}
          hint="Waiting for their day"
          icon={CalendarDays}
          tone="indigo"
        />
        <StatCard
          label="Pending drafts"
          value={state.stats.pending}
          hint="Waiting for approval"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Published"
          value={state.stats.published}
          hint="All time"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Failed"
          value={state.stats.failed}
          hint="Needs attention"
          icon={AlertTriangle}
          tone="rose"
        />
      </div>

      {(error || notice) && (
        <div
          className={cn(
            "flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium",
            error
              ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
              : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
          )}
        >
          {error ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{error || notice}</span>
        </div>
      )}

      <Card className="overflow-hidden rounded-2xl border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111726]">
        <CardHeader className="gap-3 border-b border-slate-200/80 bg-slate-50/70 pb-4 dark:border-slate-800 dark:bg-[#0C121E]/60 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-400">
              <CalendarDays className="h-4 w-4" />
            </span>
            <div>
              <CardTitle className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <span>Scheduled media</span>
                <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {media.length} item{media.length === 1 ? "" : "s"}
                </span>
              </CardTitle>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                One image per day. Draft now writes the caption from the photo and sends it for approval.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <SocialInput
              icon={CalendarDays}
              type="month"
              value={month}
              onChange={(event) => setMonth(event.target.value || currentMonth())}
              className="h-9 w-[166px] bg-white dark:bg-[#0A101B]"
            />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 w-[148px] rounded-xl border-slate-200/90 bg-white text-xs font-medium text-slate-900 shadow-xs transition-all hover:border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700/80 dark:bg-[#0A101B] dark:text-white dark:hover:border-slate-600">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#111726] dark:text-white">
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="planned">Planned</SelectItem>
                <SelectItem value="drafted">Draft ready</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="skipped">Skipped</SelectItem>
                <SelectItem value="missed">Missed</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void loadMedia()}
              disabled={loadingMedia}
              className="h-9 rounded-xl border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw className={cn("h-3.5 w-3.5", loadingMedia && "animate-spin")} />
              Refresh
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowImport((open) => !open)}
              className={cn(
                "h-9 rounded-xl border text-xs font-semibold shadow-xs transition-colors",
                showImport
                  ? "border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-200"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800",
              )}
            >
              <UploadCloud className="h-3.5 w-3.5" />
              Add images
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() =>
                void run(0, () => api("/api/admin/social/media/run-due", { method: "POST", body: "{}" }), "Due images processed")
              }
              disabled={busyId === 0}
              className="h-9 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 hover:opacity-90"
            >
              {busyId === 0 ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
              Run due
            </Button>
          </div>
        </CardHeader>

        {showImport && (
          <div className="grid gap-4 border-b border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#080D17]/70 lg:grid-cols-2">
            <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111726]">
              <div className="space-y-4">
                <div className="flex items-start gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/80 dark:bg-indigo-500/15 dark:text-indigo-400 dark:ring-indigo-500/25">
                    <ImageIcon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">
                      Import from Google Drive
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      Sync a shared Drive folder directly into the publishing calendar.
                    </p>
                  </div>
                </div>

                <label className="block space-y-1.5">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                    Shared Folder URL
                  </span>
                  <SocialInput
                    icon={Link2}
                    placeholder="https://drive.google.com/drive/folders/..."
                    value={driveUrl}
                    onChange={(event) => setDriveUrl(event.target.value)}
                    disabled={startingImport || (job?.status !== undefined && job.status !== "done" && job.status !== "failed")}
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block space-y-1.5">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Start date
                    </span>
                    <SocialInput
                      icon={CalendarDays}
                      type="date"
                      value={startDate}
                      onChange={(event) => setStartDate(event.target.value)}
                    />
                  </label>
                  <label className="block space-y-1.5">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Topic hint (optional)
                    </span>
                    <SocialInput
                      icon={Sparkles}
                      placeholder="e.g. Diwali at the studio"
                      value={topicHint}
                      onChange={(event) => setTopicHint(event.target.value)}
                    />
                  </label>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <Button
                  type="button"
                  onClick={() => void startImport()}
                  disabled={startingImport || !driveUrl.trim()}
                  className="h-9 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 hover:opacity-90"
                >
                  {startingImport ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UploadCloud className="h-3.5 w-3.5" />}
                  {startingImport ? "Starting..." : "Import folder"}
                </Button>
                {job && (
                  <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-[11px] text-slate-600 dark:border-slate-800 dark:bg-[#0A101B] dark:text-slate-300">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-slate-800 dark:text-slate-100">{job.message}</p>
                      {job.total > 0 && (
                        <span className="font-mono text-[10px] text-indigo-600 dark:text-indigo-400">
                          {jobProgress}%
                        </span>
                      )}
                    </div>
                    {job.total > 0 && (
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all"
                          style={{ width: `${jobProgress}%` }}
                        />
                      </div>
                    )}
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      Total {job.total || "?"} · Processed {job.processed} · Imported {job.imported} ·
                      Updated {job.updated}
                      {job.failed > 0 ? ` · Failed ${job.failed}` : ""}
                    </p>
                    {job.errors.length > 0 && (
                      <ul className="max-h-28 space-y-1 overflow-y-auto text-[10px] text-rose-600 dark:text-rose-400">
                        {job.errors.slice(0, 10).map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111726]">
              <div className="flex items-start gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-400 dark:ring-sky-500/25">
                  <UploadCloud className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">
                    Add images manually
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Upload files directly. Dates advance forward from the start date selected.
                  </p>
                </div>
              </div>

              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(event) => void uploadFiles(event.target.files)}
                disabled={uploading}
              />

              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInput.current?.click()}
                onDragOver={(event) => {
                  event.preventDefault();
                  if (!uploading) setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragActive(false);
                  if (!uploading) void uploadFiles(event.dataTransfer.files);
                }}
                className={cn(
                  "group/drop flex flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-all",
                  dragActive
                    ? "border-indigo-500 bg-indigo-50/70 dark:border-indigo-400 dark:bg-indigo-500/10"
                    : "border-slate-200 bg-slate-50/60 hover:border-indigo-300 hover:bg-indigo-50/30 dark:border-slate-700/80 dark:bg-[#0A101B]/70 dark:hover:border-indigo-500/40 dark:hover:bg-indigo-500/5",
                  uploading && "cursor-not-allowed opacity-60",
                )}
              >
                <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-indigo-600 shadow-xs transition-transform group-hover/drop:scale-105 dark:border-slate-700 dark:bg-[#111726] dark:text-indigo-400">
                  {uploading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <UploadCloud className="h-5 w-5" />
                  )}
                </div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {uploading ? "Uploading images..." : "Drag & drop images here, or click to browse"}
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  JPEG, PNG, WebP or TIFF · Max 15MB each
                </p>
                <span className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-700 shadow-xs dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200">
                  <FolderOpen className="h-3.5 w-3.5 text-indigo-500" />
                  Choose files
                </span>
              </button>
            </div>
          </div>
        )}

        <CardContent className="p-0">
          {loadingMedia ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500 dark:text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-500" /> Loading calendar...
            </div>
          ) : media.length === 0 ? (
            <div className="p-5">
              <Empty icon={CalendarDays}>
                No images planned for {month}. Import a Drive folder or upload a few images.
              </Empty>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
              {media.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-3.5 p-4 transition-colors hover:bg-slate-50/60 dark:hover:bg-white/[0.015] sm:flex-row sm:items-center sm:px-5"
                >
                  <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-200/90 bg-slate-50 shadow-xs dark:border-slate-700/80 dark:bg-slate-800/60">
                    <img
                      src={`/api/admin/social/media/${item.id}/image?v=${item.updatedAt}`}
                      alt={item.fileName}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={item.status} />
                      <span
                        className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200"
                        title={item.fileName}
                      >
                        {item.fileName}
                      </span>
                      {item.width && item.height && (
                        <span className="rounded-md border border-slate-200/80 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-slate-700/70 dark:bg-slate-800/50 dark:text-slate-400">
                          {item.width}×{item.height} · {formatBytes(item.size)}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <SocialInput
                        icon={CalendarDays}
                        type="date"
                        className="h-9 w-[156px]"
                        defaultValue={item.scheduledDate}
                        key={`${item.id}-${item.scheduledDate}`}
                        disabled={busyId === item.id}
                        title="Scheduled date (saves when focus leaves field)"
                        onBlur={(event) => {
                          const value = event.target.value;
                          if (!value || value === item.scheduledDate) return;
                          void run(
                            item.id,
                            () =>
                              api(`/api/admin/social/media/${item.id}`, {
                                method: "PATCH",
                                body: JSON.stringify({ scheduledDate: value }),
                              }),
                            "Date updated",
                          );
                        }}
                      />
                      <SocialInput
                        icon={PenLine}
                        containerClassName="min-w-[200px] flex-1"
                        className="h-9"
                        defaultValue={item.topicHint ?? ""}
                        key={`${item.id}-hint-${item.topicHint ?? ""}`}
                        placeholder="Optional caption angle (saves on blur)..."
                        disabled={busyId === item.id}
                        onBlur={(event) => {
                          const value = event.target.value.trim();
                          if (value === (item.topicHint ?? "")) return;
                          void run(
                            item.id,
                            () =>
                              api(`/api/admin/social/media/${item.id}`, {
                                method: "PATCH",
                                body: JSON.stringify({ topicHint: value }),
                              }),
                            "Note saved",
                          );
                        }}
                      />
                    </div>

                    {item.description && (
                      <p className="line-clamp-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                        {item.description}
                      </p>
                    )}
                    {item.error && <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">{item.error}</p>}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {item.postId && (
                      <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
                        Post #{item.postId}
                      </span>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-8 rounded-xl border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-xs hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:border-indigo-500/30 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
                      disabled={busyId === item.id || item.status === "skipped" || item.status === "published"}
                      onClick={() =>
                        void run(
                          item.id,
                          () =>
                            api(`/api/admin/social/media/${item.id}/draft`, {
                              method: "POST",
                              body: JSON.stringify({ force: false }),
                            }),
                          `Draft created for ${item.scheduledDate}`,
                        )
                      }
                    >
                      {busyId === item.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-indigo-500" />}
                      Draft now
                    </Button>
                    {item.status === "skipped" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={busyId === item.id}
                        className="h-8 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        onClick={() =>
                          void run(
                            item.id,
                            () =>
                              api(`/api/admin/social/media/${item.id}`, {
                                method: "PATCH",
                                body: JSON.stringify({ status: "planned" }),
                              }),
                            "Restored to planned",
                          )
                        }
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Restore
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={busyId === item.id || item.status === "published"}
                        className="h-8 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        onClick={() =>
                          void run(
                            item.id,
                            () =>
                              api(`/api/admin/social/media/${item.id}`, {
                                method: "PATCH",
                                body: JSON.stringify({ status: "skipped" }),
                              }),
                            "Skipped",
                          )
                        }
                      >
                        <SkipForward className="h-3.5 w-3.5" /> Skip
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10 dark:hover:text-rose-400"
                      disabled={busyId === item.id}
                      onClick={async () => {
                        const confirmed = await confirmDialog({
                          title: "Delete planned image?",
                          description: `Delete the image planned for ${item.scheduledDate}?`,
                          confirmLabel: "Delete image",
                          tone: "danger",
                        });
                        if (!confirmed) return;
                        void run(
                          item.id,
                          () => api(`/api/admin/social/media/${item.id}`, { method: "DELETE" }),
                          "Image deleted",
                        );
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="overflow-hidden rounded-2xl border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111726]">
        <CardHeader className="border-b border-slate-200/80 bg-slate-50/70 pb-4 dark:border-slate-800 dark:bg-[#0C121E]/60">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-200/80 bg-amber-50 text-amber-600 dark:border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-400">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <span>Pending drafts</span>
                {state.posts.pending.length > 0 && (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
                    {state.posts.pending.length}
                  </span>
                )}
              </CardTitle>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Drafts waiting for approval. Publishing from here bypasses Telegram and posts immediately.
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <PendingTable
            posts={state.posts.pending}
            mediaBaseUrl={state.mediaBaseUrl}
            mediaById={new Map(
              state.media.items
                .filter((item) => item.postId)
                .map((item) => [item.postId as number, item]),
            )}
            onPublish={(post) => void publish(post)}
            onDelete={(post) => void deletePost(post)}
            onReject={(post) => void reject(post)}
            busyId={busyId && busyId > 0 ? busyId : null}
          />
        </CardContent>
      </Card>
    </div>
  );
}
