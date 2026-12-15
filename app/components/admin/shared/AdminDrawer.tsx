"use client";

import { X } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

type AdminDrawerProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
};

/* Right-side detail panel used by admin lists: the table keeps a compact row
   and the full record opens here. */
export function AdminDrawer({
  open,
  onClose,
  title,
  subtitle,
  icon,
  footer,
  children,
}: AdminDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <button
        aria-label={`Close ${title}`}
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-[#111726] dark:text-slate-200">
        <div className="flex items-center gap-3 border-b border-border px-5 py-4">
          {icon && (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-indigo-500/25 bg-indigo-500/15 text-indigo-500 dark:text-indigo-400">
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold">{title}</h2>
            {subtitle && <p className="truncate text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="ml-auto"
            onClick={onClose}
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">{children}</div>

        {footer && (
          <div className="flex items-center justify-between gap-3 border-t border-border px-5 py-4">
            {footer}
          </div>
        )}
      </aside>
    </div>
  );
}

export function AdminDrawerSection({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`space-y-2 ${className ?? ""}`}>
      <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-300">
        {label}
      </p>
      <div className="rounded-xl border border-border bg-muted/20 p-3 text-sm">{children}</div>
    </section>
  );
}
