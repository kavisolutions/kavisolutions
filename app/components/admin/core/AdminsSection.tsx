"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  Download,
  Loader2,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";

import {
  AdminPagination,
  AdminToolbar,
} from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { AdminEntry } from "@/lib/admin";
import { cn } from "@/lib/utils";

type AdminsSectionProps = {
  admins: AdminEntry[];
  onReload: () => Promise<void>;
  notify: (message: string) => void;
  fail: (message: string) => void;
};

export function AdminsSection({ admins, onReload, notify, fail }: AdminsSectionProps) {
  const [adminQuery, setAdminQuery] = useState("");
  const [adminSourceFilter, setAdminSourceFilter] = useState<"all" | "env" | "db">("all");
  const [adminPage, setAdminPage] = useState(1);
  const [adminPageSize, setAdminPageSize] = useState(10);
  const [adminDraft, setAdminDraft] = useState<{ email: string } | null>(null);
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [adminFormError, setAdminFormError] = useState("");

  const filteredAdmins = useMemo(() => {
    const query = adminQuery.trim().toLowerCase();
    return admins.filter((admin) => {
      const matchesQuery = !query || admin.email.toLowerCase().includes(query);
      const matchesSource =
        adminSourceFilter === "all" || admin.source === adminSourceFilter;
      return matchesQuery && matchesSource;
    });
  }, [admins, adminQuery, adminSourceFilter]);

  const totalAdminPages = Math.max(1, Math.ceil(filteredAdmins.length / adminPageSize));
  const paginatedAdmins = useMemo(() => {
    const start = (adminPage - 1) * adminPageSize;
    return filteredAdmins.slice(start, start + adminPageSize);
  }, [filteredAdmins, adminPage, adminPageSize]);

  const addAdmin = async () => {
    if (!adminDraft || savingAdmin) return;
    const trimmed = adminDraft.email.trim();
    if (!trimmed) {
      setAdminFormError("Administrator email is required");
      return;
    }

    setSavingAdmin(true);
    setAdminFormError("");
    fail("");

    const res = await fetch("/api/admins", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email: trimmed }),
    });
    const data = await res.json().catch(() => null);

    if (!res.ok) {
      setAdminFormError(data?.error || "Failed to add admin");
      setSavingAdmin(false);
      return;
    }

    setAdminDraft(null);
    setSavingAdmin(false);
    notify("Administrator access granted");
    await onReload();
  };

  const exportAdminsCsv = () => {
    const headers = ["Email", "Source", "Status"];
    const rows = filteredAdmins.map((admin) => [
      admin.email,
      admin.source === "env" ? "System (Environment)" : "Database",
      "Active",
    ]);
    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kavi-admins-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  const removeAdmin = async (email: string) => {
    if (!window.confirm(`Remove admin privileges for ${email}?`)) return;
    fail("");

    const res = await fetch(`/api/admins?email=${encodeURIComponent(email)}`, {
      method: "DELETE",
      credentials: "include",
    });
    const data = await res.json().catch(() => null);

    if (!res.ok) {
      fail(data?.error || "Failed to remove admin");
      return;
    }

    notify("Administrator removed");
    await onReload();
  };

  return (
    <div className="space-y-4">
              {/* Grant Admin Modal */}
              {adminDraft && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                  <div className="relative my-8 w-full max-w-lg rounded-2xl border border-slate-800 bg-[#111726] p-6 shadow-2xl sm:p-8 text-slate-200">
                    <div className="mb-6 flex items-center justify-between border-b border-slate-800/80 pb-4">
                      <div>
                        <h2 className="text-lg font-bold text-white">Grant Administrator Privileges</h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Administrators have full capabilities to manage team members, roles, teams, and site settings.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAdminDraft(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                        aria-label="Close modal"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                          Administrator Email *
                        </label>
                        <Input
                          type="email"
                          placeholder="admin.colleague@kavisolutions.in"
                          value={adminDraft.email}
                          autoFocus
                          onChange={(e) => setAdminDraft({ email: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              void addAdmin();
                            }
                            if (e.key === "Escape") {
                              setAdminDraft(null);
                            }
                          }}
                          className="border-slate-700/80 bg-[#0B101B]/80 text-white placeholder:text-slate-500"
                        />
                      </div>
                    </div>

                    {adminFormError && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-400">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{adminFormError}</span>
                      </div>
                    )}

                    <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-800/80 pt-4">
                      <Button
                        variant="outline"
                        onClick={() => setAdminDraft(null)}
                        className="border-slate-700 bg-transparent text-slate-300 hover:bg-slate-800 hover:text-white"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={() => void addAdmin()}
                        disabled={savingAdmin || !adminDraft.email.trim()}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
                      >
                        {savingAdmin ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Granting…
                          </>
                        ) : (
                          "Grant Access"
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={exportAdminsCsv}
                  className="flex h-10 items-center gap-2 rounded-xl border border-slate-700/60 bg-[#131B2E] px-4 text-sm font-medium text-slate-200 transition-all hover:bg-slate-800"
                >
                  <Download className="h-4 w-4" />
                  Export
                </button>
                <Button
                  onClick={() => {
                    setAdminDraft({ email: "" });
                    setAdminFormError("");
                  }}
                  className="flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:bg-indigo-500"
                >
                  <Plus className="h-4 w-4" /> Add Administrator
                </Button>
              </div>

              {/* Search & Filter Toolbar */}
              <AdminToolbar
                searchQuery={adminQuery}
                onSearchChange={setAdminQuery}
                searchPlaceholder="Search administrators by email..."
                filters={
                  <>
                    <Select
                      value={adminSourceFilter}
                      onValueChange={(v) => setAdminSourceFilter(v as "all" | "env" | "db")}
                    >
                      <SelectTrigger className="h-10 w-[150px] sm:w-[170px] rounded-xl border-slate-800 bg-[#111726] text-xs font-medium text-slate-200 hover:border-slate-700">
                        <SelectValue placeholder="All sources" />
                      </SelectTrigger>
                      <SelectContent className="border-slate-800 bg-[#111726] text-white">
                        <SelectItem value="all">All sources</SelectItem>
                        <SelectItem value="env">System (Env)</SelectItem>
                        <SelectItem value="db">Database</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select
                      value={String(adminPageSize)}
                      onValueChange={(v) => {
                        setAdminPageSize(Number(v));
                        setAdminPage(1);
                      }}
                    >
                      <SelectTrigger className="h-10 w-[80px] rounded-xl border-slate-800 bg-[#111726] text-xs font-medium text-slate-200 hover:border-slate-700">
                        <SelectValue placeholder="10" />
                      </SelectTrigger>
                      <SelectContent className="border-slate-800 bg-[#111726] text-white">
                        <SelectItem value="5">5</SelectItem>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="20">20</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                      </SelectContent>
                    </Select>
                  </>
                }
              />

              {/* Admins Table Card */}
              <div className="rounded-2xl border border-slate-800/80 bg-[#111726]/90 overflow-hidden shadow-xl shadow-black/20">
                <Table>
                  <TableHeader className="bg-[#0C121E]/60 border-b border-slate-800/80">
                    <TableRow className="border-slate-800/80 hover:bg-transparent">
                      <TableHead className="w-[42%] pl-6 py-4 font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Administrator
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Source
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Access Level
                      </TableHead>
                      <TableHead className="w-28 font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Status
                      </TableHead>
                      <TableHead className="w-28 pr-6 text-right font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedAdmins.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={5} className="h-36 text-center text-sm text-slate-400">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <ShieldCheck className="h-6 w-6 text-slate-500" />
                            <p className="font-medium text-white">No administrators match your criteria</p>
                            <p className="text-xs text-slate-500">Try clearing your search query or filters.</p>
                            {(adminQuery || adminSourceFilter !== "all") && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="mt-2 border-slate-700 bg-slate-800 text-xs text-slate-200 hover:text-white"
                                onClick={() => {
                                  setAdminQuery("");
                                  setAdminSourceFilter("all");
                                }}
                              >
                                Clear all filters
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedAdmins.map((admin) => (
                        <TableRow
                          key={admin.email}
                          className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
                        >
                          <TableCell className="pl-6 py-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/25 shadow-sm">
                                <ShieldCheck className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-white text-sm">{admin.email}</p>
                                <p className="truncate text-xs text-slate-400 mt-0.5">
                                  {admin.source === "env"
                                    ? "Configured in server environment"
                                    : "Added via administration console"}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <span
                              className={cn(
                                "inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium",
                                admin.source === "env"
                                  ? "border-cyan-500/30 bg-cyan-500/15 text-cyan-400"
                                  : "border-purple-500/30 bg-purple-500/15 text-purple-300",
                              )}
                            >
                              {admin.source === "env" ? "System (Env)" : "Database"}
                            </span>
                          </TableCell>
                          <TableCell className="py-4">
                            <span className="inline-flex items-center rounded-full border border-blue-500/30 bg-blue-500/15 px-3 py-1 text-xs font-medium text-blue-400">
                              Full Admin
                            </span>
                          </TableCell>
                          <TableCell className="py-4">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                              Active
                            </span>
                          </TableCell>
                          <TableCell className="pr-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              {admin.source === "db" ? (
                                <button
                                  type="button"
                                  onClick={() => removeAdmin(admin.email)}
                                  title={`Revoke admin access for ${admin.email}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              ) : (
                                <span
                                  className="inline-flex items-center rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500"
                                  title="Managed via environment variables"
                                >
                                  Protected
                                </span>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>

                {/* Pagination Footer */}
                <AdminPagination
                  currentPage={adminPage}
                  totalPages={totalAdminPages}
                  totalItems={filteredAdmins.length}
                  pageSize={adminPageSize}
                  onPageChange={setAdminPage}
                  entityName="administrators"
                />
              </div>
            </div>
  );
}
