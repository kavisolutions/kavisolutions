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
    wavePath: string;
  }
> = {
  purple: {
    iconBg: "bg-indigo-500/15",
    iconColor: "text-indigo-400",
    border: "border-indigo-500/25",
    stroke: "#818cf8",
    glow: "rgba(129, 140, 248, 0.4)",
    wavePath: "M0,32 C25,32 35,12 60,20 C85,28 95,8 120,4",
  },
  emerald: {
    iconBg: "bg-emerald-500/15",
    iconColor: "text-emerald-400",
    border: "border-emerald-500/25",
    stroke: "#34d399",
    glow: "rgba(52, 211, 153, 0.4)",
    wavePath: "M0,28 C20,28 35,36 55,20 C75,4 95,16 120,6",
  },
  amber: {
    iconBg: "bg-amber-500/15",
    iconColor: "text-amber-400",
    border: "border-amber-500/25",
    stroke: "#fbbf24",
    glow: "rgba(251, 191, 36, 0.4)",
    wavePath: "M0,30 C30,30 40,24 65,26 C90,28 95,10 120,8",
  },
  cyan: {
    iconBg: "bg-cyan-500/15",
    iconColor: "text-cyan-400",
    border: "border-cyan-500/25",
    stroke: "#38bdf8",
    glow: "rgba(56, 189, 248, 0.4)",
    wavePath: "M0,34 C25,34 45,26 65,30 C85,34 95,12 120,8",
  },
  blue: {
    iconBg: "bg-blue-500/15",
    iconColor: "text-blue-400",
    border: "border-blue-500/25",
    stroke: "#60a5fa",
    glow: "rgba(96, 165, 250, 0.4)",
    wavePath: "M0,30 C30,30 40,16 65,22 C90,28 95,12 120,6",
  },
  rose: {
    iconBg: "bg-rose-500/15",
    iconColor: "text-rose-400",
    border: "border-rose-500/25",
    stroke: "#fb7185",
    glow: "rgba(251, 113, 133, 0.4)",
    wavePath: "M0,32 C25,32 40,14 65,18 C90,22 100,8 120,6",
  },
};

export function AdminKpiCard({
  label,
  value,
  icon: Icon,
  color = "purple",
  change,
  note,
  className,
}: AdminKpiItem & { className?: string }) {
  const styles = COLOR_STYLES[color] || COLOR_STYLES.purple;

  return (
    <div
      className={cn(
        "group relative flex items-center justify-between overflow-hidden rounded-2xl border border-slate-800/80 bg-[#111726]/90 p-5 shadow-lg shadow-black/20 backdrop-blur-sm transition-all hover:border-slate-700/80 hover:bg-[#131b2e]",
        className,
      )}
    >
      <div className="flex items-center gap-4 min-w-0 z-10">
        <div
          className={cn(
            "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border shadow-sm transition-transform group-hover:scale-105",
            styles.iconBg,
            styles.iconColor,
            styles.border,
          )}
        >
          <Icon className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-slate-400">{label}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight text-white">{value}</p>
          {(change || note) && (
            <p className="mt-0.5 truncate text-[11px] text-slate-500">
              {change && <span className="font-semibold text-emerald-400 mr-1.5">{change}</span>}
              {note}
            </p>
          )}
        </div>
      </div>

      {/* Glowing SVG Wave Sparkline */}
      <div className="relative shrink-0 w-28 h-10 pointer-events-none opacity-85 group-hover:opacity-100 transition-opacity">
        <svg viewBox="0 0 120 40" className="w-full h-full overflow-visible">
          <defs>
            <filter id={`glow-${color}`} x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor={styles.stroke} floodOpacity="0.45" />
            </filter>
          </defs>
          <path
            d={styles.wavePath}
            fill="none"
            stroke={styles.stroke}
            strokeWidth="3"
            strokeLinecap="round"
            filter={`url(#glow-${color})`}
          />
        </svg>
      </div>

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
