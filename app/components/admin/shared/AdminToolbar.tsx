"use client";

import { type ReactNode } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface AdminToolbarProps {
  searchQuery?: string;
  onSearchChange?: (val: string) => void;
  searchPlaceholder?: string;
  filters?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function AdminToolbar({
  searchQuery = "",
  onSearchChange,
  searchPlaceholder = "Search members, roles, or teams...",
  filters,
  actions,
  className,
}: AdminToolbarProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4",
        className,
      )}
    >
      {/* Search Input */}
      <div className="relative w-full sm:max-w-sm md:max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange?.(e.target.value)}
          placeholder={searchPlaceholder}
          className="h-10 w-full rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111726]/90 pl-10 pr-12 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 shadow-xs dark:shadow-inner focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all"
        />
        {searchQuery ? (
          <button
            type="button"
            onClick={() => onSearchChange?.("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white"
            title="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        ) : (
          <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-0.5 rounded border border-slate-200 dark:border-slate-700/60 bg-slate-100 dark:bg-slate-800/60 px-1.5 py-0.5 text-[10px] font-mono font-medium text-slate-500 dark:text-slate-400">
            <span>⌘</span>
            <span>K</span>
          </div>
        )}
      </div>

      {/* Filter and Action Controls */}
      <div className="flex flex-wrap items-center gap-2.5">
        {filters}
        {actions}
      </div>
    </div>
  );
}
