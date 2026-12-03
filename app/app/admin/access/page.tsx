"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, KeyRound, Loader2, Plus, ShieldCheck, X } from "lucide-react";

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
import { ADMIN_NAV_GROUPS } from "@/lib/admin-nav";
import { apiErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";

type AccessRole = {
  id: number;
  code: string;
  name: string;
  parentId: number | null;
  parentCode: string | null;
  sortOrder: number;
  permissions: string[];
  effectivePermissions: string[];
};

type AccessPermission = {
  id: number;
  code: string;
  name: string;
  description: string;
  sortOrder: number;
};

type Payload = { roles?: AccessRole[]; permissions?: AccessPermission[] };

const slugify = (value: string): string =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

const groupFor = (code: string): "Access" | "Workspace" | "Services" => {
  if (code.startsWith("access.") || code === "admin.portal") return "Access";
  if (code.startsWith("workspace.")) return "Workspace";
  return "Services";
};

export default function AccessRolesPage() {
  const [roles, setRoles] = useState<AccessRole[]>([]);
  const [permissions, setPermissions] = useState<AccessPermission[]>([]);
  const [selected, setSelected] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [roleName, setRoleName] = useState("");
  const [roleCode, setRoleCode] = useState("");
  const [roleParent, setRoleParent] = useState("");
  const [codeEdited, setCodeEdited] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await fetch("/api/access/roles", {
        credentials: "include",
        cache: "no-store",
      });
      const data = (await res.json().catch(() => null)) as Payload | null;
      if (!res.ok) {
        setError(apiErrorMessage(data, "Could not load access roles."));
        return;
      }
      const nextRoles = data?.roles ?? [];
      setRoles(nextRoles);
      setPermissions(data?.permissions ?? []);
      setSelected(
        (current) =>
          current ||
          nextRoles.find((role) => role.code === "super_admin")?.code ||
          nextRoles.find((role) => role.effectivePermissions.length > 0)?.code ||
          nextRoles[0]?.code ||
          "",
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

  const roleByCode = useMemo(
    () => new Map(roles.map((role) => [role.code, role])),
    [roles],
  );
  const active = roleByCode.get(selected);
  const grouped = useMemo(() => {
    const groups: Record<string, AccessPermission[]> = {
      Access: [],
      Workspace: [],
      Services: [],
    };
    for (const permission of permissions) {
      groups[groupFor(permission.code)].push(permission);
    }
    return groups;
  }, [permissions]);

  const openCreate = () => {
    setRoleName("");
    setRoleCode("");
    setRoleParent("admin");
    setCodeEdited(false);
    setCreateError("");
    setCreateOpen(true);
  };

  const createRole = async () => {
    if (!roleName.trim() || creating) return;
    setCreating(true);
    setCreateError("");
    try {
      const res = await fetch("/api/access/roles", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: roleName.trim(),
          code: roleCode.trim() || slugify(roleName),
          parentCode: roleParent === "none" ? null : roleParent,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setCreateError(apiErrorMessage(data, "Could not create the role."));
        return;
      }
      const code = data?.role?.code ?? roleCode.trim() ?? slugify(roleName);
      setCreateOpen(false);
      await load();
      setSelected(code);
    } catch {
      setCreateError("Could not reach the server. Try again.");
    } finally {
      setCreating(false);
    }
  };

  const toggle = async (permissionCode: string, enabled: boolean) => {
    if (!active || saving) return;
    setSaving(permissionCode);
    setError("");
    try {
      const res = await fetch(`/api/access/roles/${encodeURIComponent(active.code)}/permissions`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissionCode, enabled }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(apiErrorMessage(data, "Could not update this permission."));
        return;
      }
      await load();
    } catch {
      setError("Could not reach the server. Try again.");
    } finally {
      setSaving("");
    }
  };

  return (
    <AdminShell
      title="Access roles"
      subtitle="Role hierarchy and page permissions. Child grants are inherited by parent roles."
      breadcrumb="Workspace > Access roles"
      headerIcon={KeyRound}
      groups={ADMIN_NAV_GROUPS}
      activeKey="access"
      liveHref="/"
      requiredPermission="access.roles.manage"
      actions={
        <Button
          onClick={openCreate}
          className="h-10 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500"
        >
          <Plus className="mr-2 h-4 w-4" />
          Add role
        </Button>
      }
    >
      {createOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative my-8 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-slate-700 shadow-2xl dark:border-slate-800 dark:bg-[#111726] dark:text-slate-200 sm:p-8">
            <div className="mb-6 flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800/80">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                  <KeyRound className="h-4 w-4 text-indigo-500" />
                  Add access role
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Create a role such as Developer or Tester, then assign its permissions.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {createError && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                {createError}
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Role name *
                </label>
                <Input
                  value={roleName}
                  onChange={(event) => {
                    const name = event.target.value;
                    setRoleName(name);
                    if (!codeEdited) setRoleCode(slugify(name));
                  }}
                  placeholder="Tester"
                  className="border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 dark:border-slate-700/80 dark:bg-[#0B101B]/80 dark:text-white dark:placeholder:text-slate-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Role code *
                </label>
                <Input
                  value={roleCode}
                  onChange={(event) => {
                    setCodeEdited(true);
                    setRoleCode(slugify(event.target.value));
                  }}
                  placeholder="tester"
                  className="border-slate-200 bg-white font-mono text-slate-900 placeholder:text-slate-400 dark:border-slate-700/80 dark:bg-[#0B101B]/80 dark:text-white dark:placeholder:text-slate-500"
                />
                <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Stable identifier. Use lowercase letters, numbers, and underscores.
                </p>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Parent role
                </label>
                <Select value={roleParent} onValueChange={setRoleParent}>
                  <SelectTrigger className="h-10 rounded-xl border-slate-200 bg-white text-sm text-slate-900 dark:border-slate-700/80 dark:bg-[#0B101B]/80 dark:text-white">
                    <SelectValue placeholder="No parent (root role)" />
                  </SelectTrigger>
                  <SelectContent className="border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#111726] dark:text-white">
                    <SelectItem value="none">No parent (root role)</SelectItem>
                    {roles
                      .filter((role) => role.effectivePermissions.includes("admin.portal"))
                      .map((role) => (
                        <SelectItem key={role.code} value={role.code}>
                          {role.name} ({role.code})
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
                <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                  Permissions granted to this role also apply to the parent role.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-800/80">
              <Button
                variant="outline"
                onClick={() => setCreateOpen(false)}
                className="h-10 rounded-xl border-slate-200 bg-transparent text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                Cancel
              </Button>
              <Button
                onClick={() => void createRole()}
                disabled={creating || !roleName.trim()}
                className="h-10 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-500"
              >
                {creating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Create role
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
        <Card className="h-fit rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]">
          <CardHeader className="border-b border-slate-200 dark:border-slate-800/80">
            <CardTitle className="flex items-center gap-2 text-sm text-slate-900 dark:text-white">
              <ShieldCheck className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
              Roles
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 p-2">
            {loading ? (
              <div className="flex items-center justify-center py-10 text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            ) : (
              roles.map((role) => {
                return (
                  <button
                    key={role.code}
                    type="button"
                    onClick={() => setSelected(role.code)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition-colors",
                      selected === role.code
                        ? "bg-indigo-600 text-white"
                        : "text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-xs font-semibold">{role.name}</span>
                      <span
                        className={cn(
                          "block truncate font-mono text-[10px]",
                          selected === role.code ? "text-indigo-100" : "text-slate-500 dark:text-slate-500",
                        )}
                      >
                        {role.code}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        selected === role.code
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
                      )}
                    >
                      {role.effectivePermissions.length}
                    </span>
                  </button>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200 bg-white dark:border-slate-800 dark:bg-[#111726]">
          <CardHeader className="border-b border-slate-200 dark:border-slate-800/80">
            <CardTitle className="text-sm text-slate-900 dark:text-white">
              {active ? `${active.name} permissions` : "Permissions"}
            </CardTitle>
            {active && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Direct grants: {active.permissions.length} · effective with inherited:{" "}
                {active.effectivePermissions.length}
              </p>
            )}
          </CardHeader>
          <CardContent className="space-y-6 p-5">
            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                {error}
              </div>
            )}

            {loading ? (
              <div className="flex items-center justify-center py-16 text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            ) : !active ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">Select a role to see its permissions.</p>
            ) : (
              (Object.keys(grouped) as Array<keyof typeof grouped>).map((group) => (
                <div key={group} className="space-y-2">
                  <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                    {group}
                  </h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {grouped[group].map((permission) => {
                      const direct = active.permissions.includes(permission.code);
                      const inherited =
                        !direct && active.effectivePermissions.includes(permission.code);
                      const busy = saving === permission.code;
                      return (
                        <button
                          key={permission.code}
                          type="button"
                          onClick={() => void toggle(permission.code, !direct)}
                          disabled={busy}
                          className={cn(
                            "flex items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors disabled:opacity-60",
                            direct
                              ? "border-indigo-500/40 bg-indigo-50 dark:bg-indigo-500/10"
                              : inherited
                                ? "border-emerald-500/30 bg-emerald-50 dark:border-emerald-500/25 dark:bg-emerald-500/5"
                                : "border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-[#0B101B] dark:hover:border-slate-700",
                          )}
                          title={
                            inherited
                              ? "Inherited from a child role. Remove it from the child role to revoke."
                              : undefined
                          }
                        >
                          <span
                            className={cn(
                              "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border",
                              direct
                                ? "border-indigo-400 bg-indigo-500 text-white"
                                : inherited
                                  ? "border-emerald-400/60 bg-emerald-500/20 text-emerald-600 dark:text-emerald-300"
                                  : "border-slate-300 dark:border-slate-600",
                            )}
                          >
                            {busy ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : direct || inherited ? (
                              <Check className="h-3 w-3" />
                            ) : null}
                          </span>
                          <span className="min-w-0">
                            <span className="block text-xs font-semibold text-slate-900 dark:text-slate-200">
                              {permission.name}
                            </span>
                            <span className="mt-0.5 block font-mono text-[10px] text-slate-500">
                              {permission.code}
                              {inherited ? " · inherited" : ""}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}

            {active && (
              <div className="flex justify-end border-t border-slate-200 pt-4 dark:border-slate-800/80">
                <Button
                  variant="outline"
                  onClick={() => void load()}
                  disabled={Boolean(saving)}
                  className="h-9 rounded-xl border-slate-200 bg-transparent text-xs text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                >
                  Refresh
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminShell>
  );
}
