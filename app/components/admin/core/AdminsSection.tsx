"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Download,
  KeyRound,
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
import { confirmDialog } from "@/components/ui/confirm-dialog";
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

type AccessOverride = { code: string; effect: "grant" | "revoke" };

type AccessAdmin = {
  email: string;
  source: "env" | "db" | "role";
  userId: string | null;
  name: string | null;
  roleCodes: string[];
  permissions: string[];
  extras: AccessOverride[];
};

type AccessRoleOption = {
  code: string;
  name: string;
  effectivePermissions: string[];
};

type AccessPermissionOption = {
  code: string;
  name: string;
};

export function AdminsSection({ admins, onReload, notify, fail }: AdminsSectionProps) {
  const [adminQuery, setAdminQuery] = useState("");
  const [adminSourceFilter, setAdminSourceFilter] = useState<"all" | "env" | "db" | "role">("all");
  const [adminPage, setAdminPage] = useState(1);
  const [adminPageSize, setAdminPageSize] = useState(10);
  const [adminDraft, setAdminDraft] = useState<{ email: string } | null>(null);
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [adminFormError, setAdminFormError] = useState("");

  const [accessAdmins, setAccessAdmins] = useState<Record<string, AccessAdmin>>({});
  const [accessRoles, setAccessRoles] = useState<AccessRoleOption[]>([]);
  const [accessPermissions, setAccessPermissions] = useState<AccessPermissionOption[]>([]);
  const [accessTarget, setAccessTarget] = useState<AccessAdmin | null>(null);
  const [accessRoleDraft, setAccessRoleDraft] = useState("");
  const [overrideCode, setOverrideCode] = useState("");
  const [overrideEffect, setOverrideEffect] = useState<"grant" | "revoke">("grant");
  const [savingAccess, setSavingAccess] = useState(false);
  const [accessError, setAccessError] = useState("");
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignEmail, setAssignEmail] = useState("");
  const [assignRole, setAssignRole] = useState("developer");
  const [assignError, setAssignError] = useState("");
  const [assigning, setAssigning] = useState(false);

  const loadAccess = useCallback(async (): Promise<Record<string, AccessAdmin>> => {
    const [adminsRes, rolesRes] = await Promise.all([
      fetch("/api/access/admins", { credentials: "include", cache: "no-store" }),
      fetch("/api/access/roles", { credentials: "include", cache: "no-store" }),
    ]);

    const adminsData = (await adminsRes.json().catch(() => null)) as {
      admins?: AccessAdmin[];
    } | null;
    const rolesData = (await rolesRes.json().catch(() => null)) as {
      roles?: AccessRoleOption[];
      permissions?: AccessPermissionOption[];
    } | null;

    const map: Record<string, AccessAdmin> = {};
    for (const entry of adminsData?.admins ?? []) map[entry.email] = entry;
    setAccessAdmins(map);
    setAccessRoles(rolesData?.roles ?? []);
    setAccessPermissions(rolesData?.permissions ?? []);
    setOverrideCode((current) => current || rolesData?.permissions?.[0]?.code || "");
    return map;
  }, []);

  useEffect(() => {
    void loadAccess();
  }, [loadAccess]);

  const mergedAdmins = useMemo(() => {
    const map = new Map(admins.map((admin) => [admin.email, admin]));
    for (const entry of Object.values(accessAdmins)) {
      if (!map.has(entry.email)) {
        map.set(entry.email, {
          email: entry.email,
          source: entry.source === "env" ? "env" : entry.source === "role" ? "role" : "db",
          createdAt: null,
        });
      }
    }
    return Array.from(map.values());
  }, [admins, accessAdmins]);

  const filteredAdmins = useMemo(() => {
    const query = adminQuery.trim().toLowerCase();
    return mergedAdmins.filter((admin) => {
      const matchesQuery = !query || admin.email.toLowerCase().includes(query);
      const matchesSource =
        adminSourceFilter === "all" || admin.source === adminSourceFilter;
      return matchesQuery && matchesSource;
    });
  }, [mergedAdmins, adminQuery, adminSourceFilter]);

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
      admin.source === "env"
        ? "System (Environment)"
        : admin.source === "role"
          ? "Access role"
          : "Database",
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
    const confirmed = await confirmDialog({
      title: "Remove admin access?",
      description: `Remove admin privileges for ${email}?`,
      confirmLabel: "Remove admin",
      tone: "danger",
    });
    if (!confirmed) return;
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

  const openAccess = async (email: string) => {
    setAccessError("");
    let map = accessAdmins;
    if (!map[email]) map = await loadAccess();
    const entry = map[email] ?? {
      email,
      source: "db" as const,
      userId: null,
      name: null,
      roleCodes: [],
      permissions: [],
      extras: [],
    };
    setAccessTarget(entry);
    setAccessRoleDraft(entry.roleCodes[0] ?? "");
    setOverrideCode(accessPermissions[0]?.code ?? "");
    setOverrideEffect("grant");
  };

  const refreshAccessTarget = async (email: string) => {
    const map = await loadAccess();
    const entry = map[email];
    if (entry) {
      setAccessTarget(entry);
      setAccessRoleDraft(entry.roleCodes[0] ?? "");
    }
  };

  const openAssign = () => {
    setAssignEmail("");
    setAssignRole(
      accessRoles.find((role) => role.code === "developer")?.code ??
        accessRoles.find((role) => role.effectivePermissions.includes("admin.portal"))?.code ??
        accessRoles[0]?.code ??
        "",
    );
    setAssignError("");
    setAssignOpen(true);
  };

  const assignRoleByEmail = async () => {
    const email = assignEmail.trim().toLowerCase();
    if (!email || !assignRole || assigning) return;
    setAssigning(true);
    setAssignError("");
    try {
      const res = await fetch(
        `/api/access/users/by-email/${encodeURIComponent(email)}/role`,
        {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ roleCode: assignRole }),
        },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setAssignError(data?.error || "Could not assign the role.");
        return;
      }
      notify("Access role assigned");
      setAssignOpen(false);
      await loadAccess();
    } catch {
      setAssignError("Could not reach the server. Try again.");
    } finally {
      setAssigning(false);
    }
  };

  const saveAccessRole = async () => {
    if (!accessTarget?.userId || !accessRoleDraft || savingAccess) return;
    setSavingAccess(true);
    setAccessError("");
    try {
      const res = await fetch(
        `/api/access/admins/${encodeURIComponent(accessTarget.email)}/role`,
        {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ roleCode: accessRoleDraft }),
        },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setAccessError(data?.error || "Could not update the role.");
        return;
      }
      notify("Access role updated");
      await refreshAccessTarget(accessTarget.email);
    } catch {
      setAccessError("Could not reach the server. Try again.");
    } finally {
      setSavingAccess(false);
    }
  };

  const addOverride = async () => {
    if (!accessTarget?.userId || !overrideCode || savingAccess) return;
    setSavingAccess(true);
    setAccessError("");
    try {
      const res = await fetch(
        `/api/access/users/${encodeURIComponent(accessTarget.userId)}/permissions`,
        {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ permissionCode: overrideCode, effect: overrideEffect }),
        },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setAccessError(data?.error || "Could not save the override.");
        return;
      }
      notify("Permission override saved");
      await refreshAccessTarget(accessTarget.email);
    } catch {
      setAccessError("Could not reach the server. Try again.");
    } finally {
      setSavingAccess(false);
    }
  };

  const removeOverride = async (code: string) => {
    if (!accessTarget?.userId || savingAccess) return;
    setSavingAccess(true);
    setAccessError("");
    try {
      const res = await fetch(
        `/api/access/users/${encodeURIComponent(accessTarget.userId)}/permissions/${encodeURIComponent(code)}`,
        { method: "DELETE", credentials: "include" },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setAccessError(data?.error || "Could not remove the override.");
        return;
      }
      notify("Permission override removed");
      await refreshAccessTarget(accessTarget.email);
    } catch {
      setAccessError("Could not reach the server. Try again.");
    } finally {
      setSavingAccess(false);
    }
  };

  return (
    <div className="space-y-4">
              {/* Grant Admin Modal */}
              {adminDraft && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                  <div className="relative my-8 w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] p-6 shadow-2xl sm:p-8 text-slate-700 dark:text-slate-200">
                    <div className="mb-6 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80 pb-4">
                      <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Grant Administrator Privileges</h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          Administrators have full capabilities to manage team members, roles, teams, and site settings.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAdminDraft(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                        aria-label="Close modal"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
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
                          className="border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        />
                      </div>
                    </div>

                    {adminFormError && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-400">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{adminFormError}</span>
                      </div>
                    )}

                    <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800/80 pt-4">
                      <Button
                        variant="outline"
                        onClick={() => setAdminDraft(null)}
                        className="border-slate-200 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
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

              {/* Assign Role Modal */}
              {assignOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
                  <div className="relative my-8 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-slate-700 shadow-2xl dark:border-slate-800 dark:bg-[#111726] dark:text-slate-200 sm:p-8">
                    <div className="mb-6 flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800/80">
                      <div>
                        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                          <KeyRound className="h-4 w-4 text-indigo-500" />
                          Assign access role
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          For an existing login user. Grants role-based admin access, not the
                          full-admin allowlist.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAssignOpen(false)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        aria-label="Close modal"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {assignError && (
                      <div className="mb-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{assignError}</span>
                      </div>
                    )}

                    <div className="space-y-4">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                          User email *
                        </label>
                        <Input
                          type="email"
                          placeholder="developer@kavisolutions.in"
                          value={assignEmail}
                          autoFocus
                          onChange={(event) => setAssignEmail(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              void assignRoleByEmail();
                            }
                          }}
                          className="border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 dark:border-slate-700/80 dark:bg-[#0B101B]/80 dark:text-white dark:placeholder:text-slate-500"
                        />
                        <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                          The user must already have a login account. Create it from Team members
                          when adding the member.
                        </p>
                      </div>
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                          Access role *
                        </label>
                        <Select value={assignRole} onValueChange={setAssignRole}>
                          <SelectTrigger className="h-10 rounded-xl border-slate-200 bg-white text-sm text-slate-900 dark:border-slate-700/80 dark:bg-[#0B101B]/80 dark:text-white">
                            <SelectValue placeholder="Select role" />
                          </SelectTrigger>
                          <SelectContent className="border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#111726] dark:text-white">
                            {accessRoles
                              .filter((role) =>
                                role.effectivePermissions.includes("admin.portal"),
                              )
                              .map((role) => (
                                <SelectItem key={role.code} value={role.code}>
                                  {role.name} ({role.code})
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800/80">
                      <Button
                        variant="outline"
                        onClick={() => setAssignOpen(false)}
                        className="border-slate-200 bg-transparent text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={() => void assignRoleByEmail()}
                        disabled={assigning || !assignEmail.trim() || !assignRole}
                        className="bg-indigo-600 font-semibold text-white hover:bg-indigo-500"
                      >
                        {assigning ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Assign role
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Access Overrides Modal */}
              {accessTarget && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm overflow-y-auto">
                  <div className="relative my-8 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 text-slate-700 shadow-2xl dark:border-slate-800 dark:bg-[#111726] dark:text-slate-200 sm:p-8">
                    <div className="mb-6 flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800/80">
                      <div>
                        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                          <KeyRound className="h-4 w-4 text-indigo-500" />
                          Access permissions
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                          {accessTarget.email}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAccessTarget(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                        aria-label="Close modal"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {accessError && (
                      <div className="mb-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{accessError}</span>
                      </div>
                    )}

                    {!accessTarget.userId ? (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
                        {accessTarget.source === "env"
                          ? "This account comes from ADMIN_EMAILS and always has full super-admin access. Role overrides cannot reduce it."
                          : "No login account exists for this email yet. Create the user's login before assigning a role or overrides."}
                      </div>
                    ) : (
                      <div className="space-y-6">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Access role
                          </label>
                          <div className="flex flex-wrap items-center gap-2">
                            <Select value={accessRoleDraft} onValueChange={setAccessRoleDraft}>
                              <SelectTrigger className="h-10 w-[240px] rounded-xl border-slate-200 bg-white text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-[#111726] dark:text-slate-200">
                                <SelectValue placeholder="Select a role" />
                              </SelectTrigger>
                              <SelectContent className="border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#111726] dark:text-white">
                                {accessRoles.map((role) => (
                                  <SelectItem key={role.code} value={role.code}>
                                    {role.name} ({role.code})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Button
                              onClick={() => void saveAccessRole()}
                              disabled={savingAccess || !accessRoleDraft}
                              className="h-10 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-500"
                            >
                              {savingAccess ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                              Save role
                            </Button>
                          </div>
                          <p className="mt-1.5 text-[11px] text-slate-500">
                            Effective permissions: {accessTarget.permissions.length}. Child-role grants are inherited automatically.
                          </p>
                        </div>

                        <div>
                          <h3 className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Extra permissions
                          </h3>
                          {accessTarget.extras.length === 0 ? (
                            <p className="rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs text-slate-500 dark:border-slate-700">
                              No personal overrides. The role grants apply as-is.
                            </p>
                          ) : (
                            <div className="space-y-1.5">
                              {accessTarget.extras.map((extra) => (
                                <div
                                  key={extra.code}
                                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-[#0B101B]"
                                >
                                  <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                                    {extra.code}
                                  </span>
                                  <div className="flex items-center gap-2">
                                    <span
                                      className={cn(
                                        "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                                        extra.effect === "grant"
                                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                          : "bg-rose-500/10 text-rose-600 dark:text-rose-400",
                                      )}
                                    >
                                      {extra.effect}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => void removeOverride(extra.code)}
                                      disabled={savingAccess}
                                      className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200 hover:text-rose-500 dark:hover:bg-slate-800"
                                      title="Remove override"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            Add override
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <Select value={overrideCode} onValueChange={setOverrideCode}>
                              <SelectTrigger className="h-9 min-w-[220px] flex-1 rounded-xl border-slate-200 bg-white text-xs dark:border-slate-800 dark:bg-[#111726]">
                                <SelectValue placeholder="Permission" />
                              </SelectTrigger>
                              <SelectContent className="max-h-72 border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#111726] dark:text-white">
                                {accessPermissions.map((permission) => (
                                  <SelectItem key={permission.code} value={permission.code}>
                                    {permission.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Select
                              value={overrideEffect}
                              onValueChange={(value) => setOverrideEffect(value as "grant" | "revoke")}
                            >
                              <SelectTrigger className="h-9 w-[130px] rounded-xl border-slate-200 bg-white text-xs dark:border-slate-800 dark:bg-[#111726]">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent className="border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#111726] dark:text-white">
                                <SelectItem value="grant">Grant</SelectItem>
                                <SelectItem value="revoke">Revoke</SelectItem>
                              </SelectContent>
                            </Select>
                            <Button
                              onClick={() => void addOverride()}
                              disabled={savingAccess || !overrideCode}
                              className="h-9 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-500"
                            >
                              {savingAccess ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add"}
                            </Button>
                          </div>
                          <p className="mt-2 text-[11px] text-slate-500">
                            Revoke wins over a role grant. Grant adds a permission the role does not provide.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={exportAdminsCsv}
                  className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-[#131B2E] px-4 text-sm font-medium text-slate-700 dark:text-slate-200 transition-all hover:bg-slate-100 dark:hover:bg-slate-800 shadow-xs dark:shadow-none"
                >
                  <Download className="h-4 w-4" />
                  Export
                </button>
                <Button
                  variant="outline"
                  onClick={openAssign}
                  className="flex h-10 items-center gap-2 rounded-xl border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-[#131B2E] dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  <KeyRound className="h-4 w-4" /> Assign role
                </Button>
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
                      onValueChange={(v) => setAdminSourceFilter(v as "all" | "env" | "db" | "role")}
                    >
                      <SelectTrigger className="h-10 w-[150px] sm:w-[170px] rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700">
                        <SelectValue placeholder="All sources" />
                      </SelectTrigger>
                      <SelectContent className="border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-900 dark:text-white">
                        <SelectItem value="all">All sources</SelectItem>
                        <SelectItem value="env">System (Env)</SelectItem>
                        <SelectItem value="db">Database</SelectItem>
                        <SelectItem value="role">Access role</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select
                      value={String(adminPageSize)}
                      onValueChange={(v) => {
                        setAdminPageSize(Number(v));
                        setAdminPage(1);
                      }}
                    >
                      <SelectTrigger className="h-10 w-[80px] rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700">
                        <SelectValue placeholder="10" />
                      </SelectTrigger>
                      <SelectContent className="border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-900 dark:text-white">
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
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111726]/90 overflow-hidden shadow-sm dark:shadow-xl dark:shadow-black/20">
                <Table>
                  <TableHeader className="bg-slate-50 dark:bg-[#0C121E]/60 border-b border-slate-200 dark:border-slate-800/80">
                    <TableRow className="border-slate-200 dark:border-slate-800/80 hover:bg-transparent">
                      <TableHead className="w-[42%] pl-6 py-4 font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Administrator
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Source
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Access Level
                      </TableHead>
                      <TableHead className="w-28 font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Status
                      </TableHead>
                      <TableHead className="w-28 pr-6 text-right font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedAdmins.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={5} className="h-36 text-center text-sm text-slate-500 dark:text-slate-400">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <ShieldCheck className="h-6 w-6 text-slate-400 dark:text-slate-500" />
                            <p className="font-medium text-slate-900 dark:text-white">No administrators match your criteria</p>
                            <p className="text-xs text-slate-500">Try clearing your search query or filters.</p>
                            {(adminQuery || adminSourceFilter !== "all") && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="mt-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white"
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
                          className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                        >
                          <TableCell className="pl-6 py-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-200 dark:ring-indigo-500/25 shadow-xs dark:shadow-sm">
                                <ShieldCheck className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-slate-900 dark:text-white text-sm">{admin.email}</p>
                                <p className="truncate text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                  {admin.source === "env"
                                    ? "Configured in server environment"
                                    : admin.source === "role"
                                      ? "Signed-in user with an access role"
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
                                  ? "border-cyan-200 dark:border-cyan-500/30 bg-cyan-50 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-400"
                                  : admin.source === "role"
                                    ? "border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                    : "border-purple-200 dark:border-purple-500/30 bg-purple-50 dark:bg-purple-500/15 text-purple-700 dark:text-purple-300",
                              )}
                            >
                              {admin.source === "env"
                                ? "System (Env)"
                                : admin.source === "role"
                                  ? "Access role"
                                  : "Database"}
                            </span>
                          </TableCell>
                          <TableCell className="py-4">
                            <span className="inline-flex items-center rounded-full border border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/15 px-3 py-1 text-xs font-medium text-blue-700 dark:text-blue-400">
                              {admin.source === "env"
                                ? "Super Admin (system)"
                                : (() => {
                                    const codes = accessAdmins[admin.email]?.roleCodes ?? [];
                                    if (codes.length === 0) return "No access role";
                                    return codes
                                      .map(
                                        (code) =>
                                          accessRoles.find((role) => role.code === code)?.name ?? code,
                                      )
                                      .join(", ");
                                  })()}
                            </span>
                          </TableCell>
                          <TableCell className="py-4">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                              <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                              Active
                            </span>
                          </TableCell>
                          <TableCell className="pr-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => void openAccess(admin.email)}
                                title={`Manage access for ${admin.email}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                              >
                                <KeyRound className="h-4 w-4" />
                              </button>
                              {admin.source === "db" ? (
                                <button
                                  type="button"
                                  onClick={() => removeAdmin(admin.email)}
                                  title={`Revoke admin access for ${admin.email}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              ) : admin.source === "env" ? (
                                <span
                                  className="inline-flex items-center rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500"
                                  title="Managed via environment variables"
                                >
                                  Protected
                                </span>
                              ) : (
                                <span
                                  className="inline-flex items-center rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500"
                                  title="Access is managed by the assigned role"
                                >
                                  Role access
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
