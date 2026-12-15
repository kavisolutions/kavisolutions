"use client";

import { TEAM_GRADIENTS } from "@/lib/team";
import { cn } from "@/lib/utils";

export default function GradientPicker({
  value,
  onChange,
  className,
}: {
  value: string;
  onChange: (gradient: string) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2.5 rounded-xl border border-border bg-muted/40 p-3",
        className,
      )}
    >
      {TEAM_GRADIENTS.map((gradient) => (
        <button
          key={gradient}
          type="button"
          title={gradient}
          onClick={() => onChange(gradient)}
          className={`h-8 w-8 rounded-full bg-gradient-to-br ${gradient} shadow-xs transition-transform hover:scale-110 ${
            value === gradient
              ? "ring-2 ring-indigo-500 ring-offset-2 ring-offset-white dark:ring-offset-[#0B101B] scale-105"
              : "opacity-60 hover:opacity-100"
          }`}
        />
      ))}
    </div>
  );
}
