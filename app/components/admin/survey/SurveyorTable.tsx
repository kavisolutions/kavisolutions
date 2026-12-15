"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, Loader2, Mail, MapPin, Phone, Save, UserRound } from "lucide-react";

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
import { apiErrorMessage } from "@/lib/api-error";
import {
  SURVEYOR_ROLE_LABELS,
  SURVEYOR_STATUSES,
  SURVEYOR_STATUS_LABELS,
  type Surveyor,
  type SurveyorStatus,
} from "@/lib/surveyors";
import { cn } from "@/lib/utils";

const SURVEYOR_TONES: Record<string, string> = {
  verified:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
  active:
    "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300",
  applied:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
  pending:
    "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
  rejected:
    "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300",
};

const formatDate = (value: string | null): string => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
};

export function SurveyorTable({
  surveyors,
  onChanged,
}: {
  surveyors: Surveyor[];
  onChanged: () => void;
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [status, setStatus] = useState<SurveyorStatus>("applied");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return surveyors;
    return surveyors.filter((surveyor) =>
      `${surveyor.name} ${surveyor.email} ${surveyor.phone} ${surveyor.role} ${surveyor.location} ${surveyor.coverage.join(" ")} ${surveyor.skills.join(" ")}`
        .toLowerCase()
        .includes(needle),
    );
  }, [surveyors, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, safePage, pageSize]);

  const selected = useMemo(
    () => surveyors.find((surveyor) => surveyor.id === selectedId) ?? null,
    [surveyors, selectedId],
  );

  const open = (surveyor: Surveyor) => {
    setSelectedId(surveyor.id);
    setStatus(surveyor.status);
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
      const res = await fetch(`/api/surveyors/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        setError(apiErrorMessage(await res.json().catch(() => null), "Could not update status"));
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
        searchPlaceholder="Search surveyors by name, email, role or location..."
        filters={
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
        }
      />

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800/80 dark:bg-[#111726]/90 dark:shadow-xl dark:shadow-black/20">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
            <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/10 p-4">
              <UserRound className="h-7 w-7 text-indigo-600 dark:text-indigo-400" />
            </div>
            <h3 className="mt-4 text-sm font-semibold text-slate-900 dark:text-white">
              {surveyors.length === 0 ? "No surveyors registered yet" : "No surveyors match this search"}
            </h3>
            <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
              {surveyors.length === 0
                ? "Field surveyors who onboard or get added from the directory will show up here."
                : "Try a different name, email or location."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800/80 dark:bg-[#0C121E]/60 dark:text-slate-400">
                  <th className="py-4 pl-6 pr-4">Surveyor</th>
                  <th className="px-4 py-4">Role</th>
                  <th className="px-4 py-4">Location</th>
                  <th className="px-4 py-4">Coverage</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="py-4 pl-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/50">
                {paginated.map((surveyor) => (
                  <tr
                    key={surveyor.id}
                    tabIndex={0}
                    onClick={() => open(surveyor)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        open(surveyor);
                      }
                    }}
                    className="cursor-pointer transition-colors hover:bg-slate-50/80 focus:bg-slate-50/80 focus:outline-none dark:hover:bg-slate-800/30 dark:focus:bg-slate-800/30"
                  >
                    <td className="py-4 pl-6 pr-4">
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500/10 text-xs font-bold text-indigo-600 ring-1 ring-indigo-500/20 dark:bg-indigo-500/15 dark:text-indigo-400 dark:ring-indigo-500/25">
                          {surveyor.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold leading-tight text-slate-900 dark:text-white">
                            {surveyor.name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                            {surveyor.email || surveyor.phone || "—"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                        {SURVEYOR_ROLE_LABELS[surveyor.role] ?? surveyor.role}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-slate-500 dark:text-slate-400">
                        <MapPin className="h-3.5 w-3.5" />
                        {surveyor.location || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {surveyor.coverage.length} area{surveyor.coverage.length === 1 ? "" : "s"}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <Badge
                        variant="outline"
                        className={cn(
                          "rounded-full px-2.5 py-1 ring-1 ring-inset",
                          SURVEYOR_TONES[surveyor.status] ?? SURVEYOR_TONES.applied,
                        )}
                      >
                        {SURVEYOR_STATUS_LABELS[surveyor.status] ?? surveyor.status}
                      </Badge>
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
          entityName="surveyors"
        />
      </div>

      <AdminDrawer
        open={Boolean(selected)}
        onClose={close}
        title={selected?.name ?? "Surveyor"}
        subtitle="Field surveyor profile"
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
                  disabled={saving || status === selected.status}
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Update status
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
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    {selected.location || "No location"}
                  </p>
                </div>
              </AdminDrawerSection>

              <AdminDrawerSection label="Profile">
                <dl className="space-y-1.5 text-xs">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Role</dt>
                    <dd className="font-medium">{SURVEYOR_ROLE_LABELS[selected.role] ?? selected.role}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Availability</dt>
                    <dd className="font-medium">{selected.availability || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Capacity</dt>
                    <dd className="font-medium">{selected.capacity || "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Verified</dt>
                    <dd className="font-medium">{formatDate(selected.verifiedAt)}</dd>
                  </div>
                </dl>
              </AdminDrawerSection>
            </div>

            <AdminDrawerSection label="Coverage areas">
              {selected.coverage.length ? (
                <div className="flex flex-wrap gap-1.5">
                  {selected.coverage.map((area) => (
                    <span
                      key={area}
                      className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {area}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-muted-foreground">No coverage areas yet</span>
              )}
            </AdminDrawerSection>

            <div className="grid gap-4 sm:grid-cols-2">
              <AdminDrawerSection label="Languages">
                {selected.languages.length ? selected.languages.join(", ") : "—"}
              </AdminDrawerSection>
              <AdminDrawerSection label="Skills">
                {selected.skills.length ? selected.skills.join(", ") : "—"}
              </AdminDrawerSection>
            </div>

            <AdminDrawerSection label="Experience">
              <p className="whitespace-pre-wrap text-sm leading-relaxed">
                {selected.experience || "—"}
              </p>
            </AdminDrawerSection>

            <AdminDrawerSection label="Internal notes">
              <p className="whitespace-pre-wrap text-sm leading-relaxed">
                {selected.notes || "—"}
              </p>
            </AdminDrawerSection>

            <AdminDrawerSection label="Pipeline status">
              <Select value={status} onValueChange={(value) => setStatus(value as SurveyorStatus)}>
                <SelectTrigger className="h-10 w-full">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {SURVEYOR_STATUSES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {SURVEYOR_STATUS_LABELS[item]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </AdminDrawerSection>

            <p className="text-[11px] text-muted-foreground">
              Registered {formatDate(selected.createdAt)} · Updated {formatDate(selected.updatedAt)}
            </p>
          </>
        )}
      </AdminDrawer>
    </div>
  );
}
