"use client";

import {
  AlertCircle,
  BriefcaseBusiness,
  Loader2,
  Pencil,
  Trash2,
  Users,
  UserRound,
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
import { getInitials, type OrgRole, type TeamMember } from "@/lib/team";

type RoleDraft = { id?: string; name: string };

type RolesSectionProps = {
  roles: OrgRole[];
  members: TeamMember[];
  roleDraft: RoleDraft | null;
  setRoleDraft: (value: RoleDraft | null) => void;
  savingRole: boolean;
  roleFormError: string;
  setRoleFormError: (value: string) => void;
  saveRole: () => void | Promise<void>;
  deleteRole: (role: OrgRole) => void | Promise<void>;
  roleQuery: string;
  setRoleQuery: (value: string) => void;
  roleUsageFilter: "all" | "assigned" | "unassigned";
  setRoleUsageFilter: (value: "all" | "assigned" | "unassigned") => void;
  rolePage: number;
  setRolePage: (value: number) => void;
  rolePageSize: number;
  setRolePageSize: (value: number) => void;
  filteredRoles: OrgRole[];
  paginatedRoles: OrgRole[];
  totalRolePages: number;
  setRoleFilter: (value: string) => void;
  selectSection: (key: string) => void;
};

export function RolesSection(props: RolesSectionProps) {
  const {
    roles,
    members,
    roleDraft,
    setRoleDraft,
    savingRole,
    roleFormError,
    setRoleFormError,
    saveRole,
    deleteRole,
    roleQuery,
    setRoleQuery,
    roleUsageFilter,
    setRoleUsageFilter,
    rolePage,
    setRolePage,
    rolePageSize,
    setRolePageSize,
    filteredRoles,
    paginatedRoles,
    totalRolePages,
    setRoleFilter,
    selectSection,
  } = props;

  return (
            <div className="space-y-4">
              {/* Role Modal (Create / Edit) */}
              {roleDraft && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                  <div className="relative my-8 w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] p-6 shadow-2xl sm:p-8 text-slate-700 dark:text-slate-200">
                    <div className="mb-6 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80 pb-4">
                      <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                          {roleDraft.id ? "Edit Job Title" : "Add Job Title"}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {roleDraft.id
                            ? "Rename this job title across all assigned team member profiles."
                            : "Define a new job title and responsibility label for your organisation."}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setRoleDraft(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                        aria-label="Close modal"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                          Job Title *
                        </label>
                        <Input
                          placeholder="e.g. Senior Frontend Engineer, Advisor"
                          value={roleDraft.name}
                          autoFocus
                          onChange={(e) => setRoleDraft({ ...roleDraft, name: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              void saveRole();
                            }
                            if (e.key === "Escape") {
                              setRoleDraft(null);
                            }
                          }}
                          className="border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        />
                      </div>
                    </div>

                    {roleFormError && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-400">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{roleFormError}</span>
                      </div>
                    )}

                    <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800/80 pt-4">
                      <Button
                        variant="outline"
                        onClick={() => setRoleDraft(null)}
                        className="border-slate-200 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={() => void saveRole()}
                        disabled={savingRole || !roleDraft.name.trim()}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
                      >
                        {savingRole ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…
                          </>
                        ) : roleDraft.id ? (
                          "Save Job Title"
                        ) : (
                          "Create Job Title"
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Search & Filter Toolbar */}
              <AdminToolbar
                searchQuery={roleQuery}
                onSearchChange={setRoleQuery}
                searchPlaceholder="Search job titles..."
                filters={
                  <>
                    <Select
                      value={roleUsageFilter}
                      onValueChange={(v) => setRoleUsageFilter(v as "all" | "assigned" | "unassigned")}
                    >
                      <SelectTrigger className="h-10 w-[140px] sm:w-[160px] rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700">
                        <SelectValue placeholder="All statuses" />
                      </SelectTrigger>
                      <SelectContent className="border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-900 dark:text-white">
                        <SelectItem value="all">All statuses</SelectItem>
                        <SelectItem value="assigned">Assigned</SelectItem>
                        <SelectItem value="unassigned">Unassigned</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select
                      value={String(rolePageSize)}
                      onValueChange={(v) => {
                        setRolePageSize(Number(v));
                        setRolePage(1);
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

              {/* Roles Table Card */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111726]/90 overflow-hidden shadow-sm dark:shadow-xl dark:shadow-black/20">
                <Table>
                  <TableHeader className="bg-slate-50 dark:bg-[#0C121E]/60 border-b border-slate-200 dark:border-slate-800/80">
                    <TableRow className="border-slate-200 dark:border-slate-800/80 hover:bg-transparent">
                      <TableHead className="w-[36%] pl-6 py-4 font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Job Title
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Badge
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Assigned Members
                      </TableHead>
                      <TableHead className="w-20 font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Order
                      </TableHead>
                      <TableHead className="w-28 font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Status
                      </TableHead>
                      <TableHead className="w-32 pr-6 text-right font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedRoles.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={6} className="h-36 text-center text-sm text-slate-500 dark:text-slate-400">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <BriefcaseBusiness className="h-6 w-6 text-slate-400 dark:text-slate-500" />
                            <p className="font-medium text-slate-900 dark:text-white">
                              {roles.length === 0 ? "No job titles defined yet" : "No job titles match your criteria"}
                            </p>
                            <p className="text-xs text-slate-500">
                              {roles.length === 0
                                ? "Click Add Job Title in the top right to define your first job title."
                                : "Try clearing your search query or filters."}
                            </p>
                            {(roleQuery || roleUsageFilter !== "all") && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="mt-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white"
                                onClick={() => {
                                  setRoleQuery("");
                                  setRoleUsageFilter("all");
                                }}
                              >
                                Clear all filters
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedRoles.map((role) => {
                        const assignedMembers = members.filter((m) => m.role === role.name);
                        const memberCount = assignedMembers.length;

                        return (
                          <TableRow
                            key={role.id}
                            className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                          >
                            {/* Role Column */}
                            <TableCell className="pl-6 py-4">
                              <div className="flex items-center gap-3.5">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-xs font-bold text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-200 dark:ring-indigo-500/25 shadow-xs dark:shadow-sm">
                                  {getInitials(role.name)}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-slate-900 dark:text-white text-sm">
                                    {role.name}
                                  </p>
                                  <p className="truncate text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    {memberCount > 0
                                      ? `Held by ${assignedMembers
                                          .slice(0, 2)
                                          .map((m) => m.name)
                                          .join(", ")}${memberCount > 2 ? ` +${memberCount - 2} more` : ""}`
                                      : "Available for assignment"}
                                  </p>
                                </div>
                              </div>
                            </TableCell>

                            {/* Badge Column */}
                            <TableCell className="py-4">
                              <span className="inline-flex items-center rounded-full border border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/15 px-3 py-1 text-xs font-medium text-blue-700 dark:text-blue-400">
                                {role.name}
                              </span>
                            </TableCell>

                            {/* Assigned Members Column */}
                            <TableCell className="py-4">
                              {memberCount > 0 ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 dark:border-purple-500/30 bg-purple-50 dark:bg-purple-500/15 px-3 py-1 text-xs font-medium text-purple-700 dark:text-purple-300">
                                  <Users className="h-3 w-3" />
                                  {memberCount} {memberCount === 1 ? "member" : "members"}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-slate-300 dark:border-slate-700/80 bg-slate-100/70 dark:bg-slate-800/30 px-3 py-1 text-xs text-slate-500 dark:text-slate-400">
                                  <UserRound className="h-3 w-3" />
                                  No members
                                </span>
                              )}
                            </TableCell>

                            {/* Order Column */}
                            <TableCell className="py-4 font-mono text-sm font-medium text-slate-700 dark:text-slate-300">
                              {role.sortOrder}
                            </TableCell>

                            {/* Status Column */}
                            <TableCell className="py-4">
                              {memberCount > 0 ? (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                  <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                                  Active
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                  <span className="h-2 w-2 rounded-full bg-indigo-400/60" />
                                  Unassigned
                                </span>
                              )}
                            </TableCell>

                            {/* Actions Column */}
                            <TableCell className="pr-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRoleDraft({ id: role.id, name: role.name });
                                    setRoleFormError("");
                                  }}
                                  title={`Edit job title ${role.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteRole(role)}
                                  title={`Delete job title ${role.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRoleFilter(role.name);
                                    selectSection("team");
                                  }}
                                  title={`View team members with job title ${role.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                >
                                  <span className="font-bold tracking-widest text-xs">•••</span>
                                </button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>

                {/* Pagination Footer */}
                <AdminPagination
                  currentPage={rolePage}
                  totalPages={totalRolePages}
                  totalItems={filteredRoles.length}
                  pageSize={rolePageSize}
                  onPageChange={setRolePage}
                  entityName="job titles"
                />
              </div>
            </div>
  );
}
