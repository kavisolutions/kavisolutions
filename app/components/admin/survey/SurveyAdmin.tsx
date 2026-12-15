"use client";

import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Award,
  BadgeCheck,
  BarChart3,
  Building2,
  Check,
  ClipboardList,
  ExternalLink,
  Eye,
  FileText,
  FolderKanban,
  Globe2,
  Inbox,
  Layers3,
  Loader2,
  Lock,
  Mail,
  MapPin,
  MessageSquareText,
  Pencil,
  Plus,
  Save,
  Sparkles,
  Tag,
  Trash2,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";

import {
  AdminShell,
  AdminKpiRow,
  type AdminKpiItem,
} from "@/components/admin/shared";
import { LeadInbox } from "@/components/admin/leads/LeadInbox";
import { ServiceCertificatesPanel } from "@/components/admin/core/ServiceCertificatesPanel";
import { ServiceProjectsPanel } from "@/components/admin/core/ServiceProjectsPanel";
import { EnquiryTable } from "@/components/admin/survey/EnquiryTable";
import { InternalLeadsList } from "@/components/admin/survey/InternalLeadsList";
import { SurveyorTable } from "@/components/admin/survey/SurveyorTable";
import { ADMIN_SERVICES_GROUP } from "@/lib/admin-nav";
import { apiErrorMessage } from "@/lib/api-error";
import { useAuth } from "@/lib/auth-context";
import {
  EMPTY_SURVEY_CONTENT,
  isSurveyContent,
  withSurveyVerticalCount,
  type SurveyContent,
  type SurveyMetric,
  type SurveyVertical,
} from "@/lib/survey-content";
import { type SurveyEnquiry } from "@/lib/survey-enquiries";
import { type Surveyor } from "@/lib/surveyors";
import { Button } from "@/components/ui/button";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Content = SurveyContent & Record<string, unknown>;

type TabKey =
  | "brand"
  | "hero"
  | "services"
  | "network"
  | "approach"
  | "engagement"
  | "sample-projects"
  | "work"
  | "sectors"
  | "faqs"
  | "leads"
  | "lead-inbox"
  | "projects"
  | "certificates"
  | "surveyors"
  | "enquiries";

const TABS: { key: TabKey; label: string; icon: LucideIcon; hint: string }[] = [
  { key: "brand", label: "Brand & contact", icon: Globe2, hint: "Footer identity and public contact" },
  { key: "hero", label: "Hero & metrics", icon: Sparkles, hint: "Headline, intro and four metric tiles" },
  { key: "services", label: "Services", icon: Layers3, hint: "Research vertical cards on the survey page" },
  { key: "network", label: "Field network", icon: Users, hint: "Surveyor network section" },
  { key: "approach", label: "Approach", icon: ClipboardList, hint: "Step-by-step delivery process" },
  { key: "engagement", label: "Engagement models", icon: BadgeCheck, hint: "The five ways clients can work with us" },
  { key: "sample-projects", label: "Sample projects", icon: FileText, hint: "Example project cards" },
  { key: "work", label: "Previous work", icon: FileText, hint: "Past assignments and notes" },
  { key: "sectors", label: "Sectors", icon: BarChart3, hint: "Industries we work across" },
  { key: "faqs", label: "FAQs", icon: MessageSquareText, hint: "Questions and answers on the page" },
  { key: "surveyors", label: "Surveyors", icon: Users, hint: "Field surveyor registry" },
  { key: "lead-inbox", label: "Lead inbox", icon: Inbox, hint: "Website enquiries captured by the public survey form" },
  { key: "enquiries", label: "Enquiries", icon: Inbox, hint: "Client messages from the form" },
  { key: "projects", label: "Projects", icon: FolderKanban, hint: "Survey projects shown under this service" },
  { key: "certificates", label: "Certificates", icon: Award, hint: "Certificates issued for survey work" },
  { key: "leads", label: "Internal leads", icon: Lock, hint: "Confidential connections — never published" },
];

const CONTENT_TABS: TabKey[] = [
  "brand",
  "hero",
  "services",
  "network",
  "approach",
  "engagement",
  "sample-projects",
  "work",
  "sectors",
  "faqs",
];

const SERVICE_ICONS = ["🧭", "📊", "📋", "🔍", "📈", "🌍", "⚖️", "🎯", "💡", "🗳️", "🧪", "📚"];

const CARD_TILES = [
  "border-teal-200/80 bg-teal-50 text-teal-600 dark:border-teal-500/25 dark:bg-teal-500/15 dark:text-teal-300",
  "border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-300",
  "border-amber-200/80 bg-amber-50 text-amber-600 dark:border-amber-500/25 dark:bg-amber-500/15 dark:text-amber-300",
  "border-emerald-200/80 bg-emerald-50 text-emerald-600 dark:border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300",
  "border-sky-200/80 bg-sky-50 text-sky-600 dark:border-sky-500/25 dark:bg-sky-500/15 dark:text-sky-300",
];

const SURVEY_INPUT_CLASS =
  "rounded-xl border border-slate-200/90 bg-slate-50/75 text-sm text-slate-900 shadow-xs transition-all placeholder:text-slate-400 hover:border-slate-300 hover:bg-white focus-visible:border-indigo-500 focus-visible:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/20 focus-visible:ring-offset-0 dark:border-slate-700/80 dark:bg-[#0A101B]/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:hover:bg-[#0E1626] dark:focus-visible:border-indigo-400 dark:focus-visible:bg-[#0E1626] dark:focus-visible:ring-indigo-400/20";

const SURVEY_SELECT_TRIGGER_CLASS =
  "h-10 rounded-xl border-slate-200/90 bg-slate-50/75 text-xs font-medium text-slate-900 shadow-xs transition-all hover:border-slate-300 hover:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700/80 dark:bg-[#0A101B]/90 dark:text-slate-100 dark:hover:border-slate-600 dark:hover:bg-[#0E1626]";

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const withCookies = (extra: RequestInit = {}): RequestInit => ({ credentials: "include", ...extra });

type FieldProps = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  hint?: string;
  rows?: number;
  maxLength?: number;
  icon?: LucideIcon;
  type?: string;
};

function Field({
  label,
  value,
  onChange,
  placeholder,
  multiline,
  hint,
  rows = 3,
  maxLength,
  icon: Icon,
  type,
}: FieldProps) {
  return (
    <label className="group/field block space-y-1.5">
      <span className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
          {label}
        </span>
        {maxLength !== undefined && (
          <span className="font-mono text-[10px] tabular-nums text-slate-400 dark:text-slate-500">
            {value.length}/{maxLength}
          </span>
        )}
      </span>
      <span className="relative block">
        {Icon && !multiline && (
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within/field:text-indigo-500 dark:text-slate-500 dark:group-focus-within/field:text-indigo-400" />
        )}
        {multiline ? (
          <Textarea
            className={cn(SURVEY_INPUT_CLASS, "min-h-24 resize-y px-3.5 py-2.5 leading-relaxed")}
            value={value}
            rows={rows}
            maxLength={maxLength}
            placeholder={placeholder}
            onChange={(event) => onChange(event.target.value)}
          />
        ) : (
          <Input
            type={type}
            value={value}
            maxLength={maxLength}
            className={cn(SURVEY_INPUT_CLASS, "h-10 px-3.5", Icon && "pl-10")}
            placeholder={placeholder}
            onChange={(event) => onChange(event.target.value)}
          />
        )}
      </span>
      {hint && (
        <span className="block text-[11px] leading-snug text-slate-500 dark:text-slate-400">
          {hint}
        </span>
      )}
    </label>
  );
}

function SectionSubCard({
  title,
  description,
  icon: Icon,
  badge,
  children,
}: {
  title: string;
  description?: string;
  icon: LucideIcon;
  badge?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-[#0D1422]/85">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-slate-50/70 px-5 py-3.5 dark:border-slate-800 dark:bg-[#0B111E]/70">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-400">
            <Icon className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              {title}
            </h3>
            {description && (
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {description}
              </p>
            )}
          </div>
        </div>
        {badge}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-10 text-center dark:border-slate-800 dark:bg-[#0A101B]/50">
      <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 shadow-xs dark:border-slate-800 dark:bg-[#111726] dark:text-slate-500">
        <Icon className="h-5 w-5" />
      </div>
      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{title}</p>
      {description && (
        <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">{description}</p>
      )}
    </div>
  );
}

type ListField<T> = {
  key: keyof T;
  label: string;
  multiline?: boolean;
  maxLength?: number;
  icon?: LucideIcon;
};

function ObjectListEditor<T extends Record<string, unknown>>({
  items,
  fields,
  onChange,
  makeEmpty,
  addLabel = "Add item",
  singular = "Item",
  onEditingChange,
}: {
  items: T[];
  fields: ListField<T>[];
  onChange: (items: T[]) => void;
  makeEmpty: () => T;
  addLabel?: string;
  singular?: string;
  onEditingChange?: (label: string | null) => void;
}) {
  const [editing, setEditing] = useState<number | null>(null);

  const notify = (index: number | null) => onEditingChange?.(index === null ? null : `Edit ${singular}`);
  const update = (index: number, key: keyof T, value: string) =>
    onChange(items.map((item, i) => (i === index ? { ...item, [key]: value } : item)));

  const stopEditing = () => {
    setEditing(null);
    notify(null);
  };

  const remove = async (index: number) => {
    const title = fields[1] ? String(items[index]?.[fields[1].key] ?? "") : "";
    const confirmed = await confirmDialog({
      title: `Remove ${singular.toLowerCase()}?`,
      description: `Remove “${title || `${singular} ${index + 1}`}”?`,
      confirmLabel: "Remove",
      tone: "danger",
    });
    if (!confirmed) return;
    stopEditing();
    onChange(items.filter((_, i) => i !== index));
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    stopEditing();
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const add = () => {
    setEditing(items.length);
    notify(items.length);
    onChange([...items, makeEmpty()]);
  };

  return (
    <div className="space-y-3.5">
      {items.length === 0 && (
        <EmptyState
          icon={Layers3}
          title={`No ${singular.toLowerCase()}s yet`}
          description={`Add the first ${singular.toLowerCase()} below to show it on the survey page.`}
        />
      )}
      {items.map((item, index) => {
        const badge = fields[0] ? String(item[fields[0].key] ?? "") || singular : `${singular} ${index + 1}`;
        const title = fields[1] ? String(item[fields[1].key] ?? "") || `${singular} ${index + 1}` : badge;
        const summary = fields
          .slice(1)
          .map((field) => String(item[field.key] ?? ""))
          .filter(Boolean)
          .join(" · ");

        return (
          <div
            key={index}
            className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all hover:border-indigo-300 dark:border-slate-800 dark:bg-[#0D1422]/90 dark:hover:border-indigo-500/35"
          >
            <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-start sm:p-5">
              <div
                className={cn(
                  "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-base font-bold shadow-xs",
                  CARD_TILES[index % CARD_TILES.length],
                )}
              >
                {index + 1}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                    {badge}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Position {index + 1} of {items.length}
                  </span>
                </div>
                <h3 className="mt-1.5 truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {title}
                </h3>
                {summary && (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {summary}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1.5 self-start">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 rounded-xl border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  disabled={index === 0}
                  aria-label="Move up"
                  title="Move up"
                  onClick={() => move(index, -1)}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 rounded-xl border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  disabled={index === items.length - 1}
                  aria-label="Move down"
                  title="Move down"
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </Button>
                {editing !== index && (
                  <>
                    <Button
                      type="button"
                      size="icon"
                      className="h-8 w-8 rounded-xl bg-indigo-600 text-white shadow-xs hover:bg-indigo-500"
                      aria-label={`Edit ${singular}`}
                      title="Edit"
                      onClick={() => {
                        setEditing(index);
                        notify(index);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 rounded-xl border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20"
                      aria-label={`Delete ${singular}`}
                      title="Delete"
                      onClick={() => remove(index)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </>
                )}
              </div>
            </div>

            {editing === index && (
              <div className="space-y-4 border-t border-slate-200 bg-slate-50/70 px-5 py-5 dark:border-slate-800 dark:bg-[#080D17]/75">
                <div className="grid gap-4 sm:grid-cols-2">
                  {fields.map((field) => (
                    <div key={String(field.key)} className={field.multiline ? "sm:col-span-2" : undefined}>
                      <Field
                        label={field.label}
                        icon={field.icon}
                        value={String(item[field.key] ?? "")}
                        multiline={field.multiline}
                        maxLength={field.maxLength}
                        onChange={(value) => update(index, field.key, value)}
                      />
                    </div>
                  ))}
                </div>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    size="sm"
                    onClick={stopEditing}
                    className="h-9 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white shadow-xs hover:opacity-90"
                  >
                    <Check className="h-3.5 w-3.5" /> Done editing
                  </Button>
                </div>
              </div>
            )}
          </div>
        );
      })}
      <Button
        type="button"
        variant="outline"
        className="h-12 w-full rounded-2xl border-dashed border-slate-300 bg-slate-50/50 text-xs font-semibold text-slate-600 transition-all hover:border-indigo-400 hover:bg-indigo-50/40 hover:text-indigo-700 dark:border-slate-700 dark:bg-[#0A101B]/50 dark:text-slate-300 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
        onClick={add}
      >
        <Plus className="h-4 w-4" /> {addLabel}
      </Button>
    </div>
  );
}

function StringListEditor({
  label,
  values,
  onChange,
  hint,
  placeholder,
}: {
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  hint?: string;
  placeholder?: string;
}) {
  const [text, setText] = useState(values.join("\n"));
  // Re-sync when a different content revision is loaded or reset.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setText(values.join("\n"));
  }, [values]);

  return (
    <div className="space-y-4">
      <Field
        label={label}
        value={text}
        multiline
        rows={6}
        hint={`${hint ?? "One entry per line"} · ${values.length} ${values.length === 1 ? "item" : "items"}`}
        placeholder={placeholder}
        onChange={(next) => {
          setText(next);
          onChange(
            next
              .split("\n")
              .map((line) => line.trim())
              .filter(Boolean),
          );
        }}
      />
      {values.length > 0 && (
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-[#0A101B]/70">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Preview ({values.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {values.map((entry, idx) => (
              <span
                key={`${entry}-${idx}`}
                className="inline-flex items-center rounded-full border border-indigo-200/80 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 shadow-2xs dark:border-indigo-500/25 dark:bg-[#111726] dark:text-slate-200"
              >
                {entry}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function VerticalsEditor({
  items,
  onChange,
  onEditingChange,
}: {
  items: SurveyVertical[];
  onChange: (items: SurveyVertical[]) => void;
  onEditingChange?: (label: string | null) => void;
}) {
  const [editing, setEditing] = useState<number | null>(null);

  const notify = (index: number | null) => onEditingChange?.(index === null ? null : "Edit Service");
  const update = (index: number, patch: Partial<SurveyVertical>) =>
    onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)));

  const stopEditing = () => {
    setEditing(null);
    notify(null);
  };

  const remove = async (index: number) => {
    const title = items[index]?.title || `Service ${index + 1}`;
    const confirmed = await confirmDialog({
      title: "Remove survey service?",
      description: `Remove “${title}” from the survey services?`,
      confirmLabel: "Remove service",
      tone: "danger",
    });
    if (!confirmed) return;
    stopEditing();
    onChange(items.filter((_, i) => i !== index));
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    stopEditing();
    const next = [...items];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const add = () => {
    setEditing(items.length);
    notify(items.length);
    onChange([...items, { tag: "", title: "", summary: "", services: [], icon: "", hidden: false }]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#0A101B]/60 dark:text-slate-400">
        <span>
          Cards appear on the public survey page in this order. Use the arrows to reorder, edit to update details, or toggle visibility.
        </span>
        <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
          {items.length} vertical{items.length === 1 ? "" : "s"}
        </span>
      </div>

      {items.length === 0 && (
        <EmptyState
          icon={Layers3}
          title="No research verticals yet"
          description="Add a service vertical card to highlight on the public Survey & Research page."
        />
      )}

      {items.map((vertical, index) => (
        <div
          key={`${vertical.slug ?? "vertical"}-${index}`}
          className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all hover:border-indigo-300 dark:border-slate-800 dark:bg-[#0D1422]/90 dark:hover:border-indigo-500/35"
        >
          <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
            <div
              className={cn(
                "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border text-2xl shadow-xs",
                CARD_TILES[index % CARD_TILES.length],
              )}
            >
              {vertical.icon || "🧭"}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                  {vertical.tag || "Service"}
                </span>
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold",
                    vertical.hidden
                      ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300"
                      : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      vertical.hidden ? "bg-amber-500" : "bg-emerald-500",
                    )}
                  />
                  {vertical.hidden ? "Hidden" : "Live"}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Position {index + 1} of {items.length}
                </span>
              </div>
              <h3 className="mt-1.5 truncate text-base font-semibold text-slate-900 dark:text-white">
                {vertical.title || "Untitled service"}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {vertical.summary || "No summary yet — click edit to add one."}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {vertical.services.slice(0, 4).map((service, serviceIndex) => (
                  <span
                    key={`${service}-${serviceIndex}`}
                    className="rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:border-slate-700/70 dark:bg-slate-800/50 dark:text-slate-300"
                  >
                    {service}
                  </span>
                ))}
                {vertical.services.length > 4 && (
                  <span className="rounded-lg border border-slate-200/80 px-2.5 py-1 text-[11px] text-slate-500 dark:border-slate-700/70 dark:text-slate-400">
                    +{vertical.services.length - 4} more
                  </span>
                )}
                {vertical.services.length === 0 && (
                  <span className="text-[11px] text-slate-400 dark:text-slate-500">
                    No service points yet
                  </span>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 self-start">
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-xl border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                disabled={index === 0}
                aria-label={`Move ${vertical.title || "service"} up`}
                title="Move up"
                onClick={() => move(index, -1)}
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-8 w-8 rounded-xl border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                disabled={index === items.length - 1}
                aria-label={`Move ${vertical.title || "service"} down`}
                title="Move down"
                onClick={() => move(index, 1)}
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </Button>
              {editing !== index && (
                <>
                  <Button
                    type="button"
                    size="icon"
                    className="h-8 w-8 rounded-xl bg-indigo-600 text-white shadow-xs hover:bg-indigo-500"
                    aria-label={`Edit ${vertical.title || "service"}`}
                    title="Edit"
                    onClick={() => {
                      setEditing(index);
                      notify(index);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-xl border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400 dark:hover:bg-rose-500/20"
                    aria-label={`Delete ${vertical.title || "service"}`}
                    title="Delete"
                    onClick={() => remove(index)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </>
              )}
            </div>
          </div>

          {editing === index && (
            <div className="space-y-4 border-t border-slate-200 bg-slate-50/70 px-5 py-5 dark:border-slate-800 dark:bg-[#080D17]/75">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Title"
                  icon={Layers3}
                  value={vertical.title}
                  maxLength={100}
                  onChange={(value) => update(index, { title: value })}
                />
                <Field
                  label="Tag"
                  icon={Tag}
                  value={vertical.tag}
                  maxLength={50}
                  onChange={(value) => update(index, { tag: value })}
                />
                <label className="block space-y-1.5">
                  <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-500" />
                    Icon (emoji)
                  </span>
                  <Select
                    value={vertical.icon && SERVICE_ICONS.includes(vertical.icon) ? vertical.icon : undefined}
                    onValueChange={(value) => update(index, { icon: value })}
                  >
                    <SelectTrigger className={cn(SURVEY_SELECT_TRIGGER_CLASS, "max-w-56")}>
                      <SelectValue placeholder="Select Icon" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]">
                      {SERVICE_ICONS.map((icon) => (
                        <SelectItem key={icon} value={icon}>
                          {icon}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
                <div className="sm:col-span-2">
                  <Field
                    label="Summary"
                    value={vertical.summary}
                    multiline
                    maxLength={300}
                    onChange={(value) => update(index, { summary: value })}
                  />
                </div>
              </div>
              <StringListEditor
                label="Service points"
                values={vertical.services}
                onChange={(values) => update(index, { services: values })}
                hint="One service per line — shown as bullets on the public card"
              />
              <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/90 bg-white px-4 py-3 shadow-2xs dark:border-slate-800 dark:bg-[#0D1422]">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-500/25 dark:bg-indigo-500/15 dark:text-indigo-400">
                    <Eye className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      Visible on the public page
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Hidden cards stay here but are removed from the page and enquiry form.
                    </p>
                  </div>
                </div>
                <Switch
                  checked={!vertical.hidden}
                  onCheckedChange={(checked) => update(index, { hidden: !checked })}
                  aria-label="Visible on the public page"
                />
              </div>
              <div className="flex justify-end">
                <Button
                  type="button"
                  size="sm"
                  onClick={stopEditing}
                  className="h-9 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-xs font-semibold text-white shadow-xs hover:opacity-90"
                >
                  <Check className="h-3.5 w-3.5" /> Done editing
                </Button>
              </div>
            </div>
          )}
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        className="h-12 w-full rounded-2xl border-dashed border-slate-300 bg-slate-50/50 text-xs font-semibold text-slate-600 transition-all hover:border-indigo-400 hover:bg-indigo-50/40 hover:text-indigo-700 dark:border-slate-700 dark:bg-[#0A101B]/50 dark:text-slate-300 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-500/10 dark:hover:text-indigo-300"
        onClick={add}
      >
        <Plus className="h-4 w-4" /> Add service card
      </Button>
    </div>
  );
}

export default function SurveyAdmin() {
  const { session, loading: authLoading } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabKey>("brand");
  const [editingLabel, setEditingLabel] = useState<string | null>(null);
  const [content, setContent] = useState<Content | null>(null);
  const [savedContent, setSavedContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [surveyors, setSurveyors] = useState<Surveyor[]>([]);
  const [enquiries, setEnquiries] = useState<SurveyEnquiry[]>([]);
  const [leadsText, setLeadsText] = useState("");
  const [savingLeads, setSavingLeads] = useState(false);

  const mutate = useCallback((fn: (draft: Content) => void) => {
    setContent((previous) => {
      if (!previous) return previous;
      const next = clone(previous);
      fn(next);
      return next;
    });
  }, []);

  const load = useCallback(async () => {
    const [meRes, contentRes, surveyorsRes, enquiriesRes, settingsRes] = await Promise.all([
      fetch("/api/me", withCookies()),
      fetch("/api/survey/content", withCookies()),
      fetch("/api/surveyors", withCookies()),
      fetch("/api/survey/enquiries", withCookies()),
      fetch("/api/settings", withCookies()),
    ]);

    const me = await meRes.json().catch(() => null);
    if (!me?.isAdmin) {
      setIsAdmin(false);
      setLoading(false);
      return;
    }

    const [contentData, surveyorsData, enquiriesData, settingsData] = await Promise.all([
      contentRes.json().catch(() => null),
      surveyorsRes.json().catch(() => null),
      enquiriesRes.json().catch(() => null),
      settingsRes.json().catch(() => null),
    ]);

    const next: Content = isSurveyContent(contentData?.content)
      ? (contentData.content as Content)
      : (clone(EMPTY_SURVEY_CONTENT) as Content);
    setContent(next);
    setSavedContent(JSON.stringify(next));
    setSurveyors(surveyorsData?.surveyors ?? []);
    setEnquiries(enquiriesData?.enquiries ?? []);
    setLeadsText(settingsData?.settings?.surveyOpportunities ?? "");
    setIsAdmin(true);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!session) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsAdmin(false);
      setLoading(false);
      return;
    }
    void load().catch(() => {
      setIsAdmin(false);
      setLoading(false);
    });
  }, [authLoading, session, load]);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (requested && TABS.some((item) => item.key === requested)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore tab from URL after hydration
      setTab(requested as TabKey);
    }
  }, []);

  const selectTab = (key: string) => {
    if (!TABS.some((item) => item.key === key)) return;
    const tabKey = key as TabKey;
    setTab(tabKey);
    setEditingLabel(null);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tabKey);
    window.history.replaceState(null, "", url.toString());
  };

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const saveContent = async () => {
    if (!content || saving) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/survey/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(content),
      });
      if (!res.ok) {
        setError(apiErrorMessage(await res.json().catch(() => null), "Could not publish survey content"));
        return;
      }
      const data = await res.json().catch(() => null);
      const next = (data?.content ?? content) as Content;
      setContent(next);
      setSavedContent(JSON.stringify(next));
      setNotice("Published. /survey reads the new content on its next request.");
    } finally {
      setSaving(false);
    }
  };

  const saveLeads = async () => {
    setSavingLeads(true);
    setError("");
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ surveyOpportunities: leadsText }),
      });
      if (!res.ok) {
        setError(apiErrorMessage(await res.json().catch(() => null), "Could not save internal leads"));
        return;
      }
      setNotice("Internal leads saved — they stay out of the public page.");
    } finally {
      setSavingLeads(false);
    }
  };

  if (loading || isAdmin === null) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
        <Card className="w-full max-w-md text-center">
          <CardHeader>
            <CardTitle>Admin access required</CardTitle>
            <CardDescription>Sign in with an administrator account to edit survey content.</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center gap-2">
            <Link href="/login?next=/admin/survey" className="text-sm font-semibold text-primary underline">
              Sign in
            </Link>
            <Link href="/" className="text-sm font-semibold text-muted-foreground underline">
              Back to site
            </Link>
          </CardContent>
        </Card>
      </main>
    );
  }

  const active = TABS.find((item) => item.key === tab) ?? TABS[0];
  const ActiveIcon = active.icon;
  const dirty = Boolean(content && JSON.stringify(content) !== savedContent);
  const newEnquiryCount = enquiries.filter((item) => item.status === "new").length;
  const parsedInternalLeads = leadsText
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, note] = line.split("|").map((part) => part.trim());
      return { name, note };
    });

  const renderTab = (): ReactNode => {
    if (!content) return null;
    switch (tab) {
      case "brand":
        return (
          <div className="grid gap-5 lg:grid-cols-2">
            <SectionSubCard
              title="Brand Identity"
              description="Shown in the survey hero header, browser title, and footer."
              icon={Building2}
            >
              <div className="space-y-4">
                <Field
                  label="Brand name"
                  icon={Building2}
                  placeholder="e.g. Kavi Survey & Research"
                  value={content.brand.name}
                  onChange={(value) => mutate((d) => { d.brand.name = value; })}
                />
                <Field
                  label="Vertical"
                  icon={Layers3}
                  placeholder="e.g. Field Research & Data Intelligence"
                  value={content.brand.vertical}
                  onChange={(value) => mutate((d) => { d.brand.vertical = value; })}
                />
              </div>
            </SectionSubCard>

            <SectionSubCard
              title="Public Contact & Location"
              description="Displayed on the survey footer and enquiry contact strip."
              icon={Mail}
            >
              <div className="space-y-4">
                <Field
                  label="Contact name"
                  icon={UserRound}
                  placeholder="e.g. Survey Operations Desk"
                  value={content.brand.contactName}
                  onChange={(value) => mutate((d) => { d.brand.contactName = value; })}
                />
                <Field
                  label="Contact email"
                  type="email"
                  icon={Mail}
                  placeholder="e.g. survey@kavisolutions.in"
                  value={content.brand.contactEmail}
                  onChange={(value) => mutate((d) => { d.brand.contactEmail = value; })}
                />
                <Field
                  label="Location"
                  icon={MapPin}
                  placeholder="e.g. Hyderabad, Telangana"
                  value={content.brand.location}
                  onChange={(value) => mutate((d) => { d.brand.location = value; })}
                />
              </div>
            </SectionSubCard>
          </div>
        );
      case "hero":
        return (
          <div className="space-y-6">
            <SectionSubCard
              title="Hero Copy & Messaging"
              description="Headline, eyebrow pill, and primary intro displayed above the fold."
              icon={Sparkles}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Eyebrow"
                  icon={Tag}
                  value={content.hero.eyebrow}
                  onChange={(value) => mutate((d) => { d.hero.eyebrow = value; })}
                />
                <Field
                  label="Highlight phrase"
                  icon={Sparkles}
                  value={content.hero.highlight}
                  onChange={(value) => mutate((d) => { d.hero.highlight = value; })}
                />
                <Field
                  label="Headline"
                  value={content.hero.title}
                  multiline
                  onChange={(value) => mutate((d) => { d.hero.title = value; })}
                />
                <Field
                  label="Description"
                  value={content.hero.description}
                  multiline
                  onChange={(value) => mutate((d) => { d.hero.description = value; })}
                />
              </div>
            </SectionSubCard>

            <SectionSubCard
              title="Metric Tiles"
              description="Four key figures displayed directly under the hero intro."
              icon={BarChart3}
              badge={
                <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {content.hero.metrics.length} tile{content.hero.metrics.length === 1 ? "" : "s"}
                </span>
              }
            >
              <ObjectListEditor<SurveyMetric>
                items={content.hero.metrics}
                fields={[
                  { key: "value", label: "Value", maxLength: 20, icon: BarChart3 },
                  { key: "label", label: "Label", maxLength: 80, icon: Tag },
                ]}
                makeEmpty={() => ({ value: "", label: "" })}
                addLabel="Add metric"
                singular="Metric"
                onEditingChange={setEditingLabel}
                onChange={(items) => mutate((d) => { d.hero.metrics = items; })}
              />
            </SectionSubCard>
          </div>
        );
      case "services":
        return (
          <VerticalsEditor
            items={content.verticals}
            onEditingChange={setEditingLabel}
            onChange={(items) => mutate((d) => {
              d.verticals = items;
              const updated = withSurveyVerticalCount(d as SurveyContent);
              d.hero.metrics = updated.hero.metrics;
            })}
          />
        );
      case "network":
        return (
          <div className="space-y-6">
            <SectionSubCard
              title="Field Network Copy"
              description="Introductory copy for the surveyor network and statewide field capability."
              icon={Users}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Eyebrow"
                  icon={Tag}
                  value={content.network.eyebrow}
                  onChange={(value) => mutate((d) => { d.network.eyebrow = value; })}
                />
                <Field
                  label="Title"
                  icon={Users}
                  value={content.network.title}
                  onChange={(value) => mutate((d) => { d.network.title = value; })}
                />
                <Field
                  label="Description"
                  value={content.network.description}
                  multiline
                  onChange={(value) => mutate((d) => { d.network.description = value; })}
                />
                <Field
                  label="Objective"
                  value={content.network.objective}
                  multiline
                  onChange={(value) => mutate((d) => { d.network.objective = value; })}
                />
              </div>
            </SectionSubCard>

            <SectionSubCard
              title="What We Are Building"
              description="Requirements and capability highlights listed on the field network card."
              icon={ClipboardList}
            >
              <StringListEditor
                label="Requirements & highlights"
                values={content.network.requirements}
                onChange={(values) => mutate((d) => { d.network.requirements = values; })}
              />
            </SectionSubCard>
          </div>
        );
      case "approach":
        return (
          <ObjectListEditor<{ step: string; title: string; summary: string }>
            items={content.approach}
            fields={[
              { key: "step", label: "Step number", maxLength: 10, icon: Tag },
              { key: "title", label: "Title", maxLength: 100, icon: ClipboardList },
              { key: "summary", label: "Summary", multiline: true, maxLength: 300 },
            ]}
            makeEmpty={() => ({ step: "", title: "", summary: "" })}
            addLabel="Add step"
            singular="Step"
            onEditingChange={setEditingLabel}
            onChange={(items) => mutate((d) => { d.approach = items; })}
          />
        );
      case "engagement":
        return (
          <ObjectListEditor<{ title: string; summary: string; bestFor: string }>
            items={content.engagement}
            fields={[
              { key: "title", label: "Title", maxLength: 100, icon: BadgeCheck },
              { key: "summary", label: "Summary", multiline: true, maxLength: 300 },
              { key: "bestFor", label: "Best for", multiline: true, maxLength: 200 },
            ]}
            makeEmpty={() => ({ title: "", summary: "", bestFor: "" })}
            addLabel="Add engagement model"
            singular="Engagement model"
            onEditingChange={setEditingLabel}
            onChange={(items) => mutate((d) => { d.engagement = items; })}
          />
        );
      case "sample-projects":
        return (
          <ObjectListEditor<{ tag: string; title: string; desc: string }>
            items={content.sampleProjects}
            fields={[
              { key: "tag", label: "Tag", maxLength: 50, icon: Tag },
              { key: "title", label: "Title", maxLength: 100, icon: FileText },
              { key: "desc", label: "Description", multiline: true, maxLength: 300 },
            ]}
            makeEmpty={() => ({ tag: "", title: "", desc: "" })}
            addLabel="Add sample project"
            singular="Sample project"
            onEditingChange={setEditingLabel}
            onChange={(items) => mutate((d) => { d.sampleProjects = items; })}
          />
        );
      case "work":
        return (
          <ObjectListEditor<{ name: string; note: string }>
            items={content.previousWork}
            fields={[
              { key: "name", label: "Name", maxLength: 100, icon: Building2 },
              { key: "note", label: "Note", multiline: true, maxLength: 300 },
            ]}
            makeEmpty={() => ({ name: "", note: "" })}
            addLabel="Add previous work"
            singular="Previous work"
            onEditingChange={setEditingLabel}
            onChange={(items) => mutate((d) => { d.previousWork = items; })}
          />
        );
      case "sectors":
        return (
          <SectionSubCard
            title="Industry Sectors"
            description="Sectors displayed as capability pills on the public survey page."
            icon={BarChart3}
          >
            <StringListEditor
              label="Sectors"
              values={content.sectors}
              onChange={(values) => mutate((d) => { d.sectors = values; })}
              hint="One sector per line"
            />
          </SectionSubCard>
        );
      case "faqs":
        return (
          <ObjectListEditor<{ q: string; a: string }>
            items={content.faqs}
            fields={[
              { key: "q", label: "Question", maxLength: 200, icon: MessageSquareText },
              { key: "a", label: "Answer", multiline: true, maxLength: 600 },
            ]}
            makeEmpty={() => ({ q: "", a: "" })}
            addLabel="Add FAQ"
            singular="FAQ"
            onEditingChange={setEditingLabel}
            onChange={(items) => mutate((d) => { d.faqs = items; })}
          />
        );
      case "leads":
        return (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-xs text-amber-800 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-200">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" />
              <div>
                <p className="font-semibold">Admin-only internal opportunities</p>
                <p className="mt-0.5 text-[11px] opacity-90">
                  These entries stay private to administrators and are never published on /survey.
                </p>
              </div>
            </div>

            <Field
              label="Internal leads (Name | short note)"
              value={leadsText}
              multiline
              rows={10}
              placeholder={"IFMR | Research institution · exploratory\nGHMC | Greater Hyderabad Municipal Corporation"}
              hint="One lead per line, using a pipe (|) between the organisation name and note."
              onChange={setLeadsText}
            />

            <InternalLeadsList items={parsedInternalLeads} />

            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                disabled={savingLeads}
                onClick={saveLeads}
                className="h-10 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 hover:opacity-90"
              >
                {savingLeads ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                Save internal leads
              </Button>
            </div>
          </div>
        );
      case "lead-inbox":
        return <LeadInbox service="survey" title="Survey lead inbox" />;
      case "projects":
        return <ServiceProjectsPanel service="survey" />;
      case "certificates":
        return <ServiceCertificatesPanel service="survey" />;
      case "surveyors":
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-[#0A101B]/60">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                <strong className="text-slate-900 dark:text-white">{surveyors.length}</strong> registered surveyor profile{surveyors.length === 1 ? "" : "s"}
              </p>
              <Link
                href="/admin?section=surveyors"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-600 shadow-2xs transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/70 dark:text-indigo-400 dark:hover:bg-slate-800"
              >
                Open full editor <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
            <SurveyorTable surveyors={surveyors} onChanged={() => void load()} />
          </div>
        );
      case "enquiries":
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-[#0A101B]/60">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                <strong className="text-slate-900 dark:text-white">{enquiries.length}</strong> client enquir{enquiries.length === 1 ? "y" : "ies"}
              </p>
              {newEnquiryCount > 0 && (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
                  {newEnquiryCount} new
                </span>
              )}
            </div>
            <EnquiryTable enquiries={enquiries} onChanged={() => void load()} />
          </div>
        );
    }
  };

  const surveyKpis: AdminKpiItem[] = [
    {
      label: "Research Verticals",
      value: content?.verticals?.length ?? 0,
      note: "Published tracks",
      color: "purple",
      icon: BarChart3,
    },
    {
      label: "Field Surveyors",
      value: surveyors.length,
      note: "Registered team",
      color: "emerald",
      icon: Users,
    },
    {
      label: "Enquiries & Leads",
      value: enquiries.length,
      note: newEnquiryCount > 0 ? `${newEnquiryCount} unread` : "Processed",
      color: "amber",
      icon: Inbox,
    },
    {
      label: "Network Operations",
      value: surveyors.length > 0 ? "Active" : "Ready",
      note: "Statewide field teams",
      color: "cyan",
      icon: Globe2,
    },
  ];

  const hasDedicatedHeader = tab === "lead-inbox" || tab === "projects" || tab === "certificates";

  return (
    <AdminShell
      title="Survey & Research"
      subtitle={active.hint}
      breadcrumb="Services > Survey & Research"
      headerIcon={active.icon}
      kpiStrip={<AdminKpiRow items={surveyKpis} />}
      groups={[
        {
          label: "Page content",
          items: TABS.filter((item) => CONTENT_TABS.includes(item.key)).map((item) => ({
            key: item.key,
            label: item.label,
            icon: item.icon,
          })),
        },
        {
          label: "Operations",
          items: TABS.filter((item) => !CONTENT_TABS.includes(item.key)).map((item) => ({
            key: item.key,
            label: item.label,
            icon: item.icon,
            count:
              item.key === "enquiries"
                ? newEnquiryCount
                : item.key === "surveyors"
                  ? surveyors.length
                  : item.key === "leads"
                    ? parsedInternalLeads.length
                    : undefined,
          })),
        },
        ADMIN_SERVICES_GROUP,
      ]}
      activeKey={tab}
      requiredPermission="service.survey"
      activeServiceKey="service-survey"
      onNavigate={selectTab}
      liveHref="/survey"
      notice={notice}
      error={error}
      notificationCount={newEnquiryCount}
      onNotifications={() => selectTab("enquiries")}
      publishLabel="Push Changes"
      onPublish={CONTENT_TABS.includes(tab) ? saveContent : undefined}
      publishDisabled={!dirty}
      publishBusy={saving}
      actions={
        dirty ? (
          <span className="hidden rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 sm:inline-flex">
            Unsaved Changes
          </span>
        ) : undefined
      }
    >
      {/* Mobile tab selector */}
      <div className="mb-4 flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xs dark:border-slate-800 dark:bg-[#0A101B] lg:hidden">
        {TABS.map((item) => {
          const isActive = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => selectTab(item.key)}
              className={cn(
                "shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all",
                isActive
                  ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs"
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-white",
              )}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800/90 dark:bg-[#111726]/95">
        {!hasDedicatedHeader && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-[#0C121E]/60">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/20">
                <ActiveIcon className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">{active.label}</h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{active.hint}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {editingLabel && (
                <span className="rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300">
                  {editingLabel}
                </span>
              )}
              {CONTENT_TABS.includes(tab) && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold",
                    dirty
                      ? "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300"
                      : "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
                  )}
                >
                  <span
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      dirty ? "bg-amber-500" : "bg-emerald-500",
                    )}
                  />
                  {dirty ? "Draft modified" : "Synced with live"}
                </span>
              )}
            </div>
          </div>
        )}
        <div className="p-5 sm:p-6">{renderTab()}</div>
      </section>

      {CONTENT_TABS.includes(tab) && (
        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
          Changes go live on{" "}
          <Link href="/survey" className="font-medium text-indigo-600 underline hover:text-indigo-500 dark:text-indigo-400">
            /survey
          </Link>{" "}
          only after you push changes.
        </p>
      )}
    </AdminShell>
  );
}
