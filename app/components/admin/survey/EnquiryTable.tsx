"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, CalendarDays, Inbox, Loader2, Mail, Phone, Save, UserRound } from "lucide-react";

import {
  AdminDrawer,
  AdminDrawerSection,
  AdminPagination,
  AdminToolbar,
} from "@/components/admin/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiErrorMessage } from "@/lib/api-error";
import {
  SURVEY_ENQUIRY_STATUSES,
  SURVEY_ENQUIRY_STATUS_LABELS,
  type SurveyEnquiry,
  type SurveyEnquiryStatus,
} from "@/lib/survey-enquiries";
import { cn } from "@/lib/utils";

const ENQUIRY_TONES: Record<string, string> = {
  new: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
  contacted:
    "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300",
  qualified:
    "border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300",
  closed:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
};

const formatDate = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

export function EnquiryTable({
  enquiries,
  onChanged,
}: {
  enquiries: SurveyEnquiry[];
  onChanged: () => void;
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | SurveyEnquiryStatus>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState<SurveyEnquiryStatus>("new");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return enquiries.filter((enquiry) => {
      const matchesQuery =
        !needle ||
        `${enquiry.name} ${enquiry.email} ${enquiry.phone} ${enquiry.organisation} ${enquiry.message} ${enquiry.service}`
          .toLowerCase()
          .includes(needle);
      const matchesStatus = statusFilter === "all" || enquiry.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [enquiries, query, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const selected = useMemo(
    () => enquiries.find((enquiry) => enquiry.id === selectedId) ?? null,
    [enquiries, selectedId],
  );

  const open = (enquiry: SurveyEnquiry) => {
    setSelectedId(enquiry.id);
    setStatus(enquiry.status);
    setNotes(enquiry.notes);
    setError("");
  };

  const close = () => {
    setSelectedId(null);
    setError("");
  };

  const save = async () => {
    if (!selected || saving) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/survey/enquiries/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status, notes }),
      });
      if (!res.ok) {
        setError(apiErrorMessage(await res.json().catch(() => null), "Could not save enquiry"));
        return;
      }
      onChanged();
      close();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <AdminToolbar
        searchQuery={query}
        onSearchChange={(value) => {
          setQuery(value);
          setPage(1);
        }}
        searchPlaceholder="Search enquiries by name, email, organisation or message..."
        filters={
          <>
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value as "all" | SurveyEnquiryStatus);
                setPage(1);
              }}
            >
              <SelectTrigger
                aria-label="Filter by status"
                className="h-10 w-[160px] rounded-xl border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#111726] dark:text-slate-200 dark:hover:border-slate-700 sm:w-[180px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#111726] dark:text-white">
                <SelectItem value="all">All statuses</SelectItem>
                {SURVEY_ENQUIRY_STATUSES.map((item) => (
                  <SelectItem key={item} value={item}>
                    {SURVEY_ENQUIRY_STATUS_LABELS[item]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={String(pageSize)}
              onValueChange={(value) => {
                setPageSize(Number(value));
                setPage(1);
              }}
            >
              <SelectTrigger className="h-10 w-[80px] rounded-xl border-slate-200 bg-white text-xs font-medium text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-[#111726] dark:text-slate-200 dark:hover:border-slate-700">
                <SelectValue placeholder="10" />
              </SelectTrigger>
              <SelectContent className="border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#111726] dark:text-white">
                <SelectItem value="5">5</SelectItem>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
              </SelectContent>
            </Select>
          </>
        }
      />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800/80 dark:bg-[#111726]/90 dark:shadow-xl dark:shadow-black/20">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
            <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/10 p-4">
              <Inbox className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
              {enquiries.length === 0 ? "No client enquiries yet" : "No enquiries match this filter"}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              Messages submitted from the Survey &amp; Research enquiry form will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800/80 dark:bg-[#0C121E]/60 dark:text-slate-400">
                  <th className="py-4 pl-6 pr-4">Contact</th>
                  <th className="px-4 py-4">Organisation</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-4 py-4">Received</th>
                  <th className="py-4 pl-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {paginated.map((enquiry) => (
                  <tr
                    key={enquiry.id}
                    tabIndex={0}
                    onClick={() => open(enquiry)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        open(enquiry);
                      }
                    }}
                    className="cursor-pointer transition-colors hover:bg-slate-50/80 focus:bg-slate-50/80 focus:outline-none dark:hover:bg-slate-800/30 dark:focus:bg-slate-800/30"
                  >
                    <td className="py-4 pl-6 pr-4">
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500/10 text-xs font-bold text-indigo-600 ring-1 ring-indigo-500/20 dark:bg-indigo-500/15 dark:text-indigo-400 dark:ring-indigo-500/25">
                          {enquiry.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold leading-tight text-slate-900 dark:text-white">
                            {enquiry.name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                            {enquiry.email || enquiry.phone || "—"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <p className="max-w-[240px] truncate text-xs font-medium text-slate-700 dark:text-slate-200">
                        {enquiry.organisation || "Independent"}
                      </p>
                      <p className="mt-0.5 max-w-[240px] truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {enquiry.service || "Survey enquiry"}
                      </p>
                    </td>
                    <td className="px-4 py-4">
                      <Badge
                        variant="outline"
                        className={cn(
                          "rounded-full px-2.5 py-1 ring-1 ring-inset",
                          ENQUIRY_TONES[enquiry.status] ?? ENQUIRY_TONES.new,
                        )}
                      >
                        {SURVEY_ENQUIRY_STATUS_LABELS[enquiry.status] ?? enquiry.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {formatDate(enquiry.createdAt)}
                      </span>
                    </td>
                    <td className="py-4 pl-4 pr-6 text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300">
                        View
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <AdminPagination
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setPage}
          entityName="enquiries"
        />
      </div>

      <AdminDrawer
        open={Boolean(selected)}
        onClose={close}
        title={selected?.name ?? "Enquiry"}
        subtitle="Client enquiry"
        icon={<UserRound className="h-5 w-5" />}
        footer={
          selected ? (
            <>
              <span className="text-xs text-destructive">{error}</span>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={close}>
                  Cancel
                </Button>
                <Button
                  className="rounded-lg bg-gradient-to-r from-indigo-500 to-violet-600 px-5 font-semibold text-white shadow-lg shadow-indigo-500/20 hover:from-indigo-400 hover:to-violet-500"
                  size="sm"
                  onClick={() => void save()}
                  disabled={saving}
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save enquiry
                </Button>
              </div>
            </>
          ) : undefined
        }
      >
        {selected && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <AdminDrawerSection label="Contact">
                <div className="space-y-1.5">
                  <p className="text-sm font-semibold">{selected.name}</p>
                  <a
                    href={`mailto:${selected.email}`}
                    className="flex items-center gap-1.5 break-all text-xs text-primary hover:underline"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" />
                    {selected.email || "No email"}
                  </a>
                  <a
                    href={`tel:${selected.phone}`}
                    className="flex items-center gap-1.5 text-xs text-muted-foreground hover:underline"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0" />
                    {selected.phone || "No phone"}
                  </a>
                </div>
              </AdminDrawerSection>

              <AdminDrawerSection label="Received">
                <div className="space-y-1.5 text-xs">
                  <p className="flex items-center gap-1.5 font-medium">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                    {new Date(selected.createdAt).toLocaleString("en-IN")}
                  </p>
                  <p className="text-muted-foreground">
                    Organisation: {selected.organisation || "Independent"}
                  </p>
                  <p className="text-muted-foreground">Service: {selected.service || "Survey enquiry"}</p>
                </div>
              </AdminDrawerSection>
            </div>

            <AdminDrawerSection label="Enquiry message">
              <p className="whitespace-pre-wrap text-sm leading-relaxed">
                {selected.message || "—"}
              </p>
            </AdminDrawerSection>

            <AdminDrawerSection label="Pipeline status">
              <Select value={status} onValueChange={(value) => setStatus(value as SurveyEnquiryStatus)}>
                <SelectTrigger className="h-10 w-full">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {SURVEY_ENQUIRY_STATUSES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {SURVEY_ENQUIRY_STATUS_LABELS[item]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </AdminDrawerSection>

            <AdminDrawerSection label="Internal notes">
              <Textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={6}
                maxLength={500}
                placeholder="Call back tomorrow, send proposal…"
                className="resize-y"
              />
              <p className="mt-1 text-right text-[10px] tabular-nums text-muted-foreground">
                {notes.length}/500
              </p>
            </AdminDrawerSection>
          </>
        )}
      </AdminDrawer>
    </div>
  );
}
