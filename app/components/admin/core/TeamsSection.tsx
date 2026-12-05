"use client";

import {
  AlertCircle,
  Layers3,
  Loader2,
  Pencil,
  Trash2,
  UserRound,
  Users,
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
import { getInitials, type OrgTeam, type TeamMember } from "@/lib/team";

type TeamDraft = { id?: string; name: string };

type TeamsSectionProps = {
  orgTeams: OrgTeam[];
  members: TeamMember[];
  teamDraft: TeamDraft | null;
  setTeamDraft: (value: TeamDraft | null) => void;
  savingTeam: boolean;
  teamFormError: string;
  setTeamFormError: (value: string) => void;
  saveOrgTeam: () => void | Promise<void>;
  deleteOrgTeam: (team: OrgTeam) => void | Promise<void>;
  teamQuery: string;
  setTeamQuery: (value: string) => void;
  teamUsageFilter: "all" | "assigned" | "unassigned";
  setTeamUsageFilter: (value: "all" | "assigned" | "unassigned") => void;
  orgTeamPage: number;
  setOrgTeamPage: (value: number) => void;
  orgTeamPageSize: number;
  setOrgTeamPageSize: (value: number) => void;
  filteredOrgTeams: OrgTeam[];
  paginatedOrgTeams: OrgTeam[];
  totalOrgTeamPages: number;
  setTeamFilter: (value: string) => void;
  selectSection: (key: string) => void;
};

export function TeamsSection(props: TeamsSectionProps) {
  const {
    orgTeams,
    members,
    teamDraft,
    setTeamDraft,
    savingTeam,
    teamFormError,
    setTeamFormError,
    saveOrgTeam,
    deleteOrgTeam,
    teamQuery,
    setTeamQuery,
    teamUsageFilter,
    setTeamUsageFilter,
    orgTeamPage,
    setOrgTeamPage,
    orgTeamPageSize,
    setOrgTeamPageSize,
    filteredOrgTeams,
    paginatedOrgTeams,
    totalOrgTeamPages,
    setTeamFilter,
    selectSection,
  } = props;

  return (
            <div className="space-y-4">
              {/* Team Modal (Create / Edit) */}
              {teamDraft && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                  <div className="relative my-8 w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] p-6 shadow-2xl sm:p-8 text-slate-700 dark:text-slate-200">
                    <div className="mb-6 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80 pb-4">
                      <div>
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                          {teamDraft.id ? "Edit Team" : "Add New Team"}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {teamDraft.id
                            ? "Rename this functional squad across the directory."
                            : "Organise team members into functional squads or departments."}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTeamDraft(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                        aria-label="Close modal"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                          Team Name *
                        </label>
                        <Input
                          placeholder="e.g. Design & Creative, Full-Stack Engineering"
                          value={teamDraft.name}
                          autoFocus
                          onChange={(e) => setTeamDraft({ ...teamDraft, name: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              void saveOrgTeam();
                            }
                            if (e.key === "Escape") {
                              setTeamDraft(null);
                            }
                          }}
                          className="border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
                        />
                      </div>
                    </div>

                    {teamFormError && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-400">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{teamFormError}</span>
                      </div>
                    )}

                    <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800/80 pt-4">
                      <Button
                        variant="outline"
                        onClick={() => setTeamDraft(null)}
                        className="border-slate-200 dark:border-slate-700 bg-white dark:bg-transparent text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={() => void saveOrgTeam()}
                        disabled={savingTeam || !teamDraft.name.trim()}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
                      >
                        {savingTeam ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…
                          </>
                        ) : teamDraft.id ? (
                          "Save Team"
                        ) : (
                          "Create Team"
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Search & Filter Toolbar */}
              <AdminToolbar
                searchQuery={teamQuery}
                onSearchChange={setTeamQuery}
                searchPlaceholder="Search teams by name..."
                filters={
                  <>
                    <Select
                      value={teamUsageFilter}
                      onValueChange={(v) => setTeamUsageFilter(v as "all" | "assigned" | "unassigned")}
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
                      value={String(orgTeamPageSize)}
                      onValueChange={(v) => {
                        setOrgTeamPageSize(Number(v));
                        setOrgTeamPage(1);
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

              {/* Teams Table Card */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111726]/90 overflow-hidden shadow-sm dark:shadow-xl dark:shadow-black/20">
                <Table>
                  <TableHeader className="bg-slate-50 dark:bg-[#0C121E]/60 border-b border-slate-200 dark:border-slate-800/80">
                    <TableRow className="border-slate-200 dark:border-slate-800/80 hover:bg-transparent">
                      <TableHead className="w-[36%] pl-6 py-4 font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Team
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
                    {paginatedOrgTeams.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={6} className="h-36 text-center text-sm text-slate-500 dark:text-slate-400">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <Layers3 className="h-6 w-6 text-slate-400 dark:text-slate-500" />
                            <p className="font-medium text-slate-900 dark:text-white">
                              {orgTeams.length === 0 ? "No teams defined yet" : "No teams match your criteria"}
                            </p>
                            <p className="text-xs text-slate-500">
                              {orgTeams.length === 0
                                ? "Click Add Team in the top right to create your first squad."
                                : "Try clearing your search query or filters."}
                            </p>
                            {(teamQuery || teamUsageFilter !== "all") && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="mt-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white"
                                onClick={() => {
                                  setTeamQuery("");
                                  setTeamUsageFilter("all");
                                }}
                              >
                                Clear all filters
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedOrgTeams.map((team) => {
                        const assignedMembers = members.filter((m) => m.teamId === team.id);
                        const memberCount = assignedMembers.length;

                        return (
                          <TableRow
                            key={team.id}
                            className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                          >
                            {/* Team Column */}
                            <TableCell className="pl-6 py-4">
                              <div className="flex items-center gap-3.5">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 dark:bg-purple-500/15 text-xs font-bold text-purple-700 dark:text-purple-400 ring-1 ring-purple-200 dark:ring-purple-500/25 shadow-xs dark:shadow-sm">
                                  {getInitials(team.name)}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-slate-900 dark:text-white text-sm">
                                    {team.name}
                                  </p>
                                  <p className="truncate text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                    {memberCount > 0
                                      ? `${assignedMembers
                                          .slice(0, 2)
                                          .map((m) => m.name)
                                          .join(", ")}${memberCount > 2 ? ` +${memberCount - 2} more` : ""}`
                                      : "No members assigned yet"}
                                  </p>
                                </div>
                              </div>
                            </TableCell>

                            {/* Badge Column */}
                            <TableCell className="py-4">
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 dark:border-purple-500/30 bg-purple-50 dark:bg-purple-500/15 px-3 py-1 text-xs font-medium text-purple-700 dark:text-purple-300">
                                <Users className="h-3 w-3" />
                                {team.name}
                              </span>
                            </TableCell>

                            {/* Assigned Members Column */}
                            <TableCell className="py-4">
                              {memberCount > 0 ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/15 px-3 py-1 text-xs font-medium text-blue-700 dark:text-blue-400">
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
                              {team.sortOrder}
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
                                    setTeamDraft({ id: team.id, name: team.name });
                                    setTeamFormError("");
                                  }}
                                  title={`Edit ${team.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteOrgTeam(team)}
                                  title={`Delete ${team.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTeamFilter(team.id);
                                    selectSection("team");
                                  }}
                                  title={`View team members in ${team.name}`}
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
                  currentPage={orgTeamPage}
                  totalPages={totalOrgTeamPages}
                  totalItems={filteredOrgTeams.length}
                  pageSize={orgTeamPageSize}
                  onPageChange={setOrgTeamPage}
                  entityName="teams"
                />
              </div>
            </div>
  );
}
