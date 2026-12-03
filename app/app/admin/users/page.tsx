"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  KeyRound,
  Loader2,
  Search,
  ShieldCheck,
  UserCog,
  X,
} from "lucide-react";

import { AdminShell } from "@/components/admin/shared";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { ADMIN_NAV_GROUPS } from "@/lib/admin-nav";
import { apiErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";

type AccessOverride = { code: string; effect: "grant" | "revoke" };

type UserAccess = {
  id: string;
  email: string;
  name: string | null;
  roleCodes: string[];
  roles: Array<{ code: string; name: string }>;
  permissions: string[];
  extras: AccessOverride[];
  isAdmin: boolean;
  createdAt: string;
};

type AccessRole = {
  code: string;
  name: string;
  effectivePermissions: string[];
};

type AccessPermission = {
  code: string;
  name: string;
};

export default function UsersPage() {
  const [users, setUsers] = useState<UserAccess[]>([]);
  const [roles, setRoles] = useState<AccessRole[]>([]);
  const [permissions, setPermissions] = useState<AccessPermission[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [target, setTarget] = useState<UserAccess | null>(null);
  const [roleDraft, setRoleDraft] = useState("");
  const [overrideCode, setOverrideCode] = useState("");
  const [overrideEffect, setOverrideEffect] = useState<"grant" | "revoke">("grant");
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [usersRes, rolesRes] = await Promise.all([
        fetch("/api/access/users", { credentials: "include", cache: "no-store" }),
        fetch("/api/access/roles", { credentials: "include", cache: "no-store" }),
      ]);
      const usersData = (await usersRes.json().catch(() => null)) as {
        users?: UserAccess[];
      } | null;
      const rolesData = (await rolesRes.json().catch(() => null)) as {
        roles?: AccessRole[];
        permissions?: AccessPermission[];
      } | null;

      if (!usersRes.ok) {
        setError(apiErrorMessage(usersData, "Could not load users."));
        return;
      }

      const nextUsers = usersData?.users ?? [];
      setUsers(nextUsers);
      setRoles(rolesData?.roles ?? []);
      setPermissions(rolesData?.permissions ?? []);
      setOverrideCode((current) => current || rolesData?.permissions?.[0]?.code || "");
      setTarget((current) =>
        current ? nextUsers.find((user) => user.id === current.id) ?? null : null,
      );
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredUsers = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return users;
    return users.filter((user) =>
      `${user.name ?? ""} ${user.email} ${user.roleCodes.join(" ")}`
        .toLowerCase()
        .includes(term),
    );
  }, [users, query]);

  const openUser = (user: UserAccess) => {
    setTarget(user);
    setRoleDraft(user.roleCodes[0] ?? "");
    setOverrideCode(permissions[0]?.code ?? "");
    setOverrideEffect("grant");
    setModalError("");
  };

  const saveRole = async () => {
    if (!target || !roleDraft || saving) return;
    setSaving(true);
    setModalError("");
    try {
      const res = await fetch(
        `/api/access/users/by-email/${encodeURIComponent(target.email)}/role`,
        {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ roleCode: roleDraft }),
        },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setModalError(data?.error || "Could not assign the role.");
        return;
      }
      await load();
    } catch {
      setModalError("Could not reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const addOverride = async () => {
    if (!target || !overrideCode || saving) return;
    setSaving(true);
    setModalError("");
    try {
      const res = await fetch(`/api/access/users/${encodeURIComponent(target.id)}/permissions`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissionCode: overrideCode, effect: overrideEffect }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setModalError(data?.error || "Could not save the override.");
        return;
      }
      await load();
    } catch {
      setModalError("Could not reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const removeOverride = async (code: string) => {
    if (!target || saving) return;
    setSaving(true);
    setModalError("");
    try {
      const res = await fetch(
        `/api/access/users/${encodeURIComponent(target.id)}/permissions/${encodeURIComponent(code)}`,
        { method: "DELETE", credentials: "include" },
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setModalError(data?.error || "Could not remove the override.");
        return;
      }
      await load();
    } catch {
      setModalError("Could not reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell
      title="Users"
      subtitle="Login accounts, access roles, and per-user permission overrides."
      breadcrumb="Workspace > Users"
      headerIcon={UserCog}
      groups={ADMIN_NAV_GROUPS}
      activeKey="users"
      liveHref="/"
      requiredPermission="access.users.manage"
    >
      <Card className="rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]">
        <CardHeader className="border-b border-slate-200 dark:border-slate-800/80">
          <CardTitle className="flex items-center gap-2 text-sm text-slate-900 dark:text-white">
            <UserCog className="h-4 w-4 text-indigo-500" />
            Login users
          </CardTitle>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create login accounts from Team members, then assign their access role here.
          </p>
        </CardHeader>
        <CardContent className="space-y-4 p-4 sm:p-5">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search users by name, email, or role..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 dark:border-slate-800 dark:bg-[#0B101B] dark:text-white dark:placeholder:text-slate-500"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800/80">
            <Table>
              <TableHeader className="bg-slate-50 dark:bg-[#0C121E]/60">
                <TableRow className="border-slate-200 hover:bg-transparent dark:border-slate-800/80">
                  <TableHead className="pl-6 text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    User
                  </TableHead>
                  <TableHead className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Access role
                  </TableHead>
                  <TableHead className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Permissions
                  </TableHead>
                  <TableHead className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Status
                  </TableHead>
                  <TableHead className="w-28 pr-6 text-right text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Actions
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={5} className="h-36 text-center">
                      <Loader2 className="mx-auto h-5 w-5 animate-spin text-slate-400" />
                    </TableCell>
                  </TableRow>
                ) : filteredUsers.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={5} className="h-36 text-center text-sm text-slate-500 dark:text-slate-400">
                      No login users match.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredUsers.map((user) => (
                    <TableRow
                      key={user.id}
                      className="border-b border-slate-100 transition-colors hover:bg-slate-50/80 dark:border-slate-800/50 dark:hover:bg-slate-800/30"
                    >
                      <TableCell className="pl-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-400 dark:ring-indigo-500/25">
                            <UserCog className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                              {user.name || user.email.split("@")[0]}
                            </p>
                            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-4">
                        {user.roles.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {user.roles.map((role) => (
                              <span
                                key={role.code}
                                className="inline-flex items-center rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-400"
                              >
                                {role.name}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500 dark:text-slate-400">No role</span>
                        )}
                      </TableCell>
                      <TableCell className="py-4 text-xs text-slate-600 dark:text-slate-300">
                        {user.permissions.length} allowed
                      </TableCell>
                      <TableCell className="py-4">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 text-xs font-semibold",
                            user.isAdmin
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-slate-500 dark:text-slate-400",
                          )}
                        >
                          <span
                            className={cn(
                              "h-2 w-2 rounded-full",
                              user.isAdmin ? "bg-emerald-500" : "bg-slate-400",
                            )}
                          />
                          {user.isAdmin ? "Admin access" : "No admin access"}
                        </span>
                      </TableCell>
                      <TableCell className="pr-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => openUser(user)}
                          title={`Manage access for ${user.email}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-indigo-50 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                        >
                          <KeyRound className="h-4 w-4" />
                        </button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {target && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative my-8 w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 text-slate-700 shadow-2xl dark:border-slate-800 dark:bg-[#111726] dark:text-slate-200 sm:p-8">
            <div className="mb-6 flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800/80">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                  <ShieldCheck className="h-4 w-4 text-indigo-500" />
                  User access
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {target.name ? `${target.name} · ` : ""}
                  {target.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTarget(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalError && (
              <div className="mb-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-400">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{modalError}</span>
              </div>
            )}

            <div className="space-y-6">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Access role
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <Select value={roleDraft} onValueChange={setRoleDraft}>
                    <SelectTrigger className="h-10 w-[260px] rounded-xl border-slate-200 bg-white text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-[#111726] dark:text-slate-200">
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent className="border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#111726] dark:text-white">
                      {roles
                        .filter((role) => role.effectivePermissions.includes("admin.portal"))
                        .map((role) => (
                          <SelectItem key={role.code} value={role.code}>
                            {role.name} ({role.code})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <Button
                    onClick={() => void saveRole()}
                    disabled={saving || !roleDraft}
                    className="h-10 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Save role
                  </Button>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Effective permissions: {target.permissions.length}. Child-role grants are inherited
                  automatically.
                </p>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Extra permissions
                </h3>
                {target.extras.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs text-slate-500 dark:border-slate-700">
                    No personal overrides.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {target.extras.map((extra) => (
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
                            disabled={saving}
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
                      {permissions.map((permission) => (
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
                    disabled={saving || !overrideCode}
                    className="h-9 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white hover:bg-indigo-500"
                  >
                    {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add"}
                  </Button>
                </div>
                <p className="mt-2 text-[11px] text-slate-500">
                  Revoke wins over a role grant. Grant adds a permission the role does not provide.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
