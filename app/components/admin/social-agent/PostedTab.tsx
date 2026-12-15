"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CalendarDays, CheckCircle2, Clock, Send } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import type { AgentState } from "./types";
import { PostTable, StatCard } from "./ui";

const filters = [
  { id: "all", label: "All" },
  { id: "instagram", label: "Instagram" },
  { id: "facebook", label: "Facebook" },
  { id: "linkedin", label: "LinkedIn" },
  { id: "youtube", label: "YouTube" },
];

export function PostedTab({ state }: { state: AgentState }) {
  const [filter, setFilter] = useState("all");

  const history = useMemo(() => {
    if (filter === "all") return state.posts.history;
    return state.posts.history.filter((post) =>
      String(post.targets || "")
        .split(",")
        .map((value) => value.trim())
        .includes(filter),
    );
  }, [state.posts.history, filter]);

  const results = useMemo(() => {
    if (filter === "all") return state.posts.results;
    return state.posts.results.filter((result) => result.platform === filter);
  }, [state.posts.results, filter]);

  const mediaById = useMemo(
    () =>
      new Map(
        state.media.items
          .filter((item) => item.postId)
          .map((item) => [item.postId as number, item]),
      ),
    [state.media.items],
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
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
        <StatCard
          label="Pending"
          value={state.stats.pending}
          hint="Waiting for approval"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Scheduled"
          value={state.stats.planned}
          hint="Images left in the calendar"
          icon={CalendarDays}
          tone="indigo"
        />
      </div>

      <Card className="overflow-hidden rounded-2xl border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111726]">
        <CardHeader className="gap-3 border-b border-slate-200/80 bg-slate-50/70 pb-4 dark:border-slate-800 dark:bg-[#0C121E]/60 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-200/80 bg-emerald-50 text-emerald-600 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-400">
              <Send className="h-4 w-4" />
            </span>
            <div>
              <CardTitle className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                <span>Post history</span>
                <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {history.length}
                </span>
              </CardTitle>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Published, failed and rejected posts. Links open the live platform post when available.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200/90 bg-white p-1 shadow-xs dark:border-slate-700/80 dark:bg-[#0A101B]">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-all",
                  filter === item.id
                    ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-white",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="p-4 sm:p-5">
          <PostTable
            posts={history}
            results={results}
            mediaBaseUrl={state.mediaBaseUrl}
            mediaById={mediaById}
            empty="No posts match this filter."
          />
        </CardContent>
      </Card>
    </div>
  );
}
