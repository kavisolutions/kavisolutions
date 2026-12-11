"use client";

import { useMemo, useState } from "react";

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
        <StatCard label="Published" value={state.stats.published} hint="All time" />
        <StatCard label="Failed" value={state.stats.failed} hint="Needs attention" />
        <StatCard label="Pending" value={state.stats.pending} hint="Waiting for approval" />
        <StatCard label="Scheduled" value={state.stats.planned} hint="Images left in the calendar" />
      </div>

      <Card className="rounded-2xl border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111726]">
        <CardHeader className="gap-3 border-b border-slate-200 pb-4 dark:border-slate-800/80 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-sm font-semibold text-slate-900 dark:text-white">
              Post history
            </CardTitle>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Published, failed and rejected posts. Links open the live platform post when available.
            </p>
          </div>
          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800/60">
            {filters.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 text-[10px] font-semibold transition-colors",
                  filter === item.id
                    ? "bg-indigo-600 text-white"
                    : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white",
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
