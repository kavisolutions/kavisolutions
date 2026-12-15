"use client";

import { type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type KpiColor = "purple" | "emerald" | "amber" | "cyan" | "blue" | "rose";

export interface AdminKpiItem {
  id?: string;
  label: string;
  value: string | number;
  icon: LucideIcon;
  color?: KpiColor;
  change?: string;
  note?: string;
  trend?: number[]; // optional data points or defaults to realistic sparkline
}

const COLOR_STYLES: Record<
  KpiColor,
  {
    iconBg: string;
    iconColor: string;
    border: string;
    stroke: string;
    glow: string;
  }
> = {
  purple: {
    iconBg: "bg-indigo-500/10 dark:bg-indigo-500/15",
    iconColor: "text-indigo-600 dark:text-indigo-400",
    border: "border-indigo-200 dark:border-indigo-500/25",
    stroke: "#6366f1",
    glow: "rgba(99, 102, 241, 0.4)",
  },
  emerald: {
    iconBg: "bg-emerald-500/10 dark:bg-emerald-500/15",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    border: "border-emerald-200 dark:border-emerald-500/25",
    stroke: "#10b981",
    glow: "rgba(16, 185, 129, 0.4)",
  },
  amber: {
    iconBg: "bg-amber-500/10 dark:bg-amber-500/15",
    iconColor: "text-amber-600 dark:text-amber-400",
    border: "border-amber-200 dark:border-amber-500/25",
    stroke: "#f59e0b",
    glow: "rgba(245, 158, 11, 0.4)",
  },
  cyan: {
    iconBg: "bg-cyan-500/10 dark:bg-cyan-500/15",
    iconColor: "text-cyan-600 dark:text-cyan-400",
    border: "border-cyan-200 dark:border-cyan-500/25",
    stroke: "#0ea5e9",
    glow: "rgba(14, 165, 233, 0.4)",
  },
  blue: {
    iconBg: "bg-blue-500/10 dark:bg-blue-500/15",
    iconColor: "text-blue-600 dark:text-blue-400",
    border: "border-blue-200 dark:border-blue-500/25",
    stroke: "#3b82f6",
    glow: "rgba(59, 130, 246, 0.4)",
  },
  rose: {
    iconBg: "bg-rose-500/10 dark:bg-rose-500/15",
    iconColor: "text-rose-600 dark:text-rose-400",
    border: "border-rose-200 dark:border-rose-500/25",
    stroke: "#f43f5e",
    glow: "rgba(244, 63, 94, 0.4)",
  },
};

const sparklinePath = (values: number[]): string => {
  if (values.length < 2) return "";

  const width = 120;
  const height = 40;
  const padding = 4;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;

  return values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width;
      const y = height - padding - ((value - min) / range) * (height - padding * 2);
      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
};

export function AdminKpiCard({
  label,
  value,
  icon: Icon,
  color = "purple",
  change,
  note,
  trend,
  className,
}: AdminKpiItem & { className?: string }) {
  const styles = COLOR_STYLES[color] || COLOR_STYLES.purple;
  const path = trend ? sparklinePath(trend) : "";

  return (
    <div
      className={cn(
        "group relative flex items-center justify-between overflow-hidden rounded-2xl border border-slate-200/90 dark:border-slate-800/80 bg-white dark:bg-[#111726]/90 p-5 shadow-sm dark:shadow-lg dark:shadow-black/20 backdrop-blur-sm transition-all hover:border-slate-300 dark:hover:border-slate-700/80 hover:bg-slate-50/80 dark:hover:bg-[#131b2e]",
        className,
      )}
    >
      <div className="flex items-center gap-4 min-w-0 z-10">
        <div
          className={cn(
            "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border shadow-xs dark:shadow-sm transition-transform group-hover:scale-105",
            styles.iconBg,
            styles.iconColor,
            styles.border,
          )}
        >
          <Icon className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</p>
          {(change || note) && (
            <p className="mt-0.5 truncate text-[11px] text-slate-500">
              {change && <span className="font-semibold text-emerald-600 dark:text-emerald-400 mr-1.5">{change}</span>}
              {note}
            </p>
          )}
        </div>
      </div>

      {path && (
        <div className="relative shrink-0 w-28 h-10 pointer-events-none opacity-85 group-hover:opacity-100 transition-opacity">
          <svg viewBox="0 0 120 40" className="w-full h-full overflow-visible">
            <defs>
              <filter id={`glow-${color}`} x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor={styles.stroke} floodOpacity="0.45" />
              </filter>
            </defs>
            <path
              d={path}
              fill="none"
              stroke={styles.stroke}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter={`url(#glow-${color})`}
            />
          </svg>
        </div>
      )}

      {/* Subtle ambient corner light */}
      <div
        className="pointer-events-none absolute -right-6 -bottom-6 h-24 w-24 rounded-full blur-2xl opacity-10 group-hover:opacity-20 transition-opacity"
        style={{ backgroundColor: styles.stroke }}
      />
    </div>
  );
}

export function AdminKpiRow({
  items,
  className,
}: {
  items: AdminKpiItem[];
  className?: string;
}) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6",
        className,
      )}
    >
      {items.map((item, idx) => (
        <AdminKpiCard key={item.id || item.label || idx} {...item} />
      ))}
    </div>
  );
}
