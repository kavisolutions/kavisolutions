"use client";

import {
  AlertCircle,
  Loader2,
  Pencil,
  Search,
  Settings2,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from "lucide-react";

import GradientPicker from "@/components/GradientPicker";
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
import { getInitials, type OrgRole, type OrgTeam, type TeamMember } from "@/lib/team";
import { cn } from "@/lib/utils";

type MemberDraft = {
  id?: string;
  name: string;
  role: string;
  teamId: string;
  bio: string;
  profileUrl: string;
  linkedinUrl: string;
  gradient: string;
  sortOrder: number;
  imageUrl: string;
  email: string;
  password: string;
};

type TeamSectionProps = {
  roles: OrgRole[];
  orgTeams: OrgTeam[];
  draft: MemberDraft | null;
  setDraft: (value: MemberDraft | null) => void;
  savingMember: boolean;
  formError: string;
  uploading: boolean;
  uploadImage: (file: File) => void | Promise<void>;
  saveMember: () => void | Promise<void>;
  deleteMember: (member: TeamMember) => void | Promise<void>;
  memberQuery: string;
  setMemberQuery: (value: string) => void;
  roleFilter: string;
  setRoleFilter: (value: string) => void;
  teamFilter: string;
  setTeamFilter: (value: string) => void;
  memberPage: number;
  setMemberPage: (value: number) => void;
  memberPageSize: number;
  setMemberPageSize: (value: number) => void;
  filteredMembers: TeamMember[];
  paginatedMembers: TeamMember[];
  totalMemberPages: number;
  setPreview: (value: string | null) => void;
};

export function TeamSection(props: TeamSectionProps) {
  const {
    roles,
    orgTeams,
    draft,
    setDraft,
    savingMember,
    formError,
    uploading,
    uploadImage,
    saveMember,
    deleteMember,
    memberQuery,
    setMemberQuery,
    roleFilter,
    setRoleFilter,
    teamFilter,
    setTeamFilter,
    memberPage,
    setMemberPage,
    memberPageSize,
    setMemberPageSize,
    filteredMembers,
    paginatedMembers,
    totalMemberPages,
    setPreview,
  } = props;

  return (
            <div className="space-y-4">
              {/* Member Edit / Add Modal */}
              {draft && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                  <div className="relative my-8 w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-2xl sm:p-8">
                    <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
                      <div>
                        <h2 className="text-lg font-bold text-foreground">
                          {draft.id ? "Edit Team Member" : "Add New Team Member"}
                        </h2>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {draft.id ? "Update member profile, team assignment and public visibility." : "Add a team member to showcase on the public website."}
                        </p>
                      </div>
                      <button
                        onClick={() => setDraft(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        aria-label="Close modal"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">Full Name *</label>
                        <Input
                          placeholder="e.g. Sireesha Busani"
                          value={draft.name}
                          onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">Role / Title</label>
                        <Select
                          value={draft.role || "__none__"}
                          onValueChange={(value) => setDraft({ ...draft, role: value === "__none__" ? "" : value })}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select role" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">No role assigned</SelectItem>
                            {roles.map((role) => (
                              <SelectItem key={role.id} value={role.name}>
                                {role.name}
                              </SelectItem>
                            ))}
                            {draft.role && !roles.some((r) => r.name === draft.role) && (
                              <SelectItem value={draft.role}>{draft.role}</SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">Team / Department</label>
                        <Select
                          value={draft.teamId || "__none__"}
                          onValueChange={(value) =>
                            setDraft({ ...draft, teamId: value === "__none__" ? "" : value })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select team" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__">No team assigned</SelectItem>
                            {orgTeams.map((team) => (
                              <SelectItem key={team.id} value={team.id}>
                                {team.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">Sort Order</label>
                        <Input
                          type="number"
                          placeholder="0"
                          value={draft.sortOrder}
                          onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value) })}
                        />
                        <p className="mt-1 text-[11px] text-muted-foreground">Lower numbers appear first.</p>
                      </div>

                      {/* Photo Upload & Preview Card */}
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">Profile Photo</label>
                        <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-2.5">
                          {draft.imageUrl ? (
                            <img
                              src={draft.imageUrl}
                              alt="Member photo"
                              className="h-11 w-11 rounded-full object-cover ring-2 ring-border"
                            />
                          ) : (
                            <div className={`flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-tr ${draft.gradient || "from-blue-600 to-indigo-600"} text-xs font-bold text-white shadow-xs`}>
                              {draft.name ? getInitials(draft.name) : <User className="h-5 w-5" />}
                            </div>
                          )}
                          <div className="flex flex-col gap-1 min-w-0">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-primary hover:underline">
                              <Upload className="h-3 w-3" />
                              {uploading ? "Uploading..." : draft.imageUrl ? "Change photo" : "Upload photo"}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) uploadImage(file);
                                }}
                              />
                            </label>
                            {draft.imageUrl && (
                              <div className="flex items-center gap-2 text-[11px]">
                                <button
                                  type="button"
                                  onClick={() => setPreview(draft.imageUrl)}
                                  className="text-muted-foreground hover:text-foreground"
                                >
                                  Preview
                                </button>
                                <span className="text-muted-foreground/40">·</span>
                                <button
                                  type="button"
                                  onClick={() => setDraft({ ...draft, imageUrl: "" })}
                                  className="text-destructive hover:underline"
                                >
                                  Remove
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">Portfolio URL</label>
                        <Input
                          placeholder="https://..."
                          value={draft.profileUrl}
                          onChange={(e) => setDraft({ ...draft, profileUrl: e.target.value })}
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">LinkedIn URL</label>
                        <Input
                          placeholder="https://linkedin.com/in/..."
                          value={draft.linkedinUrl}
                          onChange={(e) => setDraft({ ...draft, linkedinUrl: e.target.value })}
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">Avatar Card Colour Theme</label>
                        <GradientPicker
                          value={draft.gradient}
                          onChange={(gradient) => setDraft({ ...draft, gradient })}
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">Bio / About</label>
                        <textarea
                          className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          placeholder="Brief biography or description of their role and passions..."
                          rows={3}
                          value={draft.bio}
                          onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                        />
                      </div>

                      {!draft.id && (
                        <>
                          <div>
                            <label className="mb-1.5 block text-xs font-semibold text-foreground">Login Email (optional)</label>
                            <Input
                              placeholder="colleague@kavisolutions.in"
                              value={draft.email}
                              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                            />
                          </div>
                          <div>
                            <label className="mb-1.5 block text-xs font-semibold text-foreground">Login Password (optional)</label>
                            <Input
                              type="password"
                              placeholder="Minimum 8 characters"
                              value={draft.password}
                              onChange={(e) => setDraft({ ...draft, password: e.target.value })}
                            />
                          </div>
                        </>
                      )}
                    </div>

                    {formError && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{formError}</span>
                      </div>
                    )}

                    <div className="mt-6 flex items-center justify-end gap-3 border-t border-border pt-4">
                      <Button variant="outline" onClick={() => setDraft(null)}>
                        Cancel
                      </Button>
                      <Button onClick={saveMember} disabled={savingMember || uploading} className="font-semibold">
                        {savingMember ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…
                          </>
                        ) : (
                          "Save Member"
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Search & Filter Toolbar */}
              <AdminToolbar
                searchQuery={memberQuery}
                onSearchChange={setMemberQuery}
                searchPlaceholder="Search members, roles, or teams..."
                filters={
                  <>
                    <Select value={roleFilter} onValueChange={setRoleFilter}>
                      <SelectTrigger className="h-10 w-[130px] sm:w-[150px] rounded-xl border-slate-800 bg-[#111726] text-xs font-medium text-slate-200 hover:border-slate-700">
                        <SelectValue placeholder="All roles" />
                      </SelectTrigger>
                      <SelectContent className="border-slate-800 bg-[#111726] text-white">
                        <SelectItem value="all">All roles</SelectItem>
                        <SelectItem value="__unassigned__">Unassigned</SelectItem>
                        {roles.map((r) => (
                          <SelectItem key={r.id} value={r.name}>
                            {r.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Select value={teamFilter} onValueChange={setTeamFilter}>
                      <SelectTrigger className="h-10 w-[130px] sm:w-[150px] rounded-xl border-slate-800 bg-[#111726] text-xs font-medium text-slate-200 hover:border-slate-700">
                        <SelectValue placeholder="All teams" />
                      </SelectTrigger>
                      <SelectContent className="border-slate-800 bg-[#111726] text-white">
                        <SelectItem value="all">All teams</SelectItem>
                        <SelectItem value="__unassigned__">No team</SelectItem>
                        {orgTeams.map((t) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Select
                      value={String(memberPageSize)}
                      onValueChange={(v) => {
                        setMemberPageSize(Number(v));
                        setMemberPage(1);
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

              {/* Members Table Card */}
              <div className="rounded-2xl border border-slate-800/80 bg-[#111726]/90 overflow-hidden shadow-xl shadow-black/20">
                <Table>
                  <TableHeader className="bg-[#0C121E]/60 border-b border-slate-800/80">
                    <TableRow className="border-slate-800/80 hover:bg-transparent">
                      <TableHead className="w-[32%] pl-6 py-4 font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Member
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Role
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Team
                      </TableHead>
                      <TableHead className="w-20 font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Order
                      </TableHead>
                      <TableHead className="w-28 font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Status
                      </TableHead>
                      <TableHead className="w-32 pr-6 text-right font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedMembers.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={6} className="h-36 text-center text-sm text-slate-400">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <Search className="h-6 w-6 text-slate-500" />
                            <p className="font-medium text-white">No team members match your criteria</p>
                            <p className="text-xs text-slate-500">Try clearing your search query or filters.</p>
                            {(memberQuery || roleFilter !== "all" || teamFilter !== "all") && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="mt-2 border-slate-700 bg-slate-800 text-xs text-slate-200 hover:text-white"
                                onClick={() => {
                                  setMemberQuery("");
                                  setRoleFilter("all");
                                  setTeamFilter("all");
                                }}
                              >
                                Clear all filters
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedMembers.map((member) => (
                        <TableRow
                          key={member.id}
                          className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
                        >
                          {/* Member Column */}
                          <TableCell className="pl-6 py-4">
                            <div className="flex items-center gap-3.5">
                              {member.imageUrl ? (
                                <button
                                  type="button"
                                  onClick={() => setPreview(member.imageUrl)}
                                  className="relative shrink-0 group"
                                  title={`Preview ${member.name}'s photo`}
                                >
                                  <img
                                    src={member.imageUrl}
                                    alt={member.name}
                                    className="h-10 w-10 rounded-full object-cover ring-2 ring-slate-700/60 shadow-md group-hover:scale-105 transition-transform"
                                  />
                                </button>
                              ) : (
                                <div
                                  className={cn(
                                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-md ring-2 ring-slate-700/60",
                                    member.gradient
                                      ? `bg-gradient-to-tr ${member.gradient}`
                                      : "bg-gradient-to-tr from-indigo-600 to-violet-500",
                                  )}
                                >
                                  {member.initials || getInitials(member.name)}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-white text-sm">
                                  {member.name}
                                </p>
                                <p className="truncate text-xs text-slate-400 mt-0.5">
                                  {member.email || "No login linked"}
                                </p>
                              </div>
                            </div>
                          </TableCell>

                          {/* Role Column */}
                          <TableCell className="py-4">
                            {member.role ? (
                              <span className="inline-flex items-center rounded-full border border-blue-500/30 bg-blue-500/15 px-3 py-1 text-xs font-medium text-blue-400">
                                {member.role}
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full border border-dashed border-slate-700/80 bg-slate-800/30 px-3 py-1 text-xs text-slate-400">
                                Unassigned
                              </span>
                            )}
                          </TableCell>

                          {/* Team Column */}
                          <TableCell className="py-4">
                            {member.teamName ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/15 px-3 py-1 text-xs font-medium text-purple-300">
                                <Users className="h-3 w-3" />
                                {member.teamName}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-slate-700/80 bg-slate-800/30 px-3 py-1 text-xs text-slate-400">
                                <Settings2 className="h-3 w-3" />
                                No team
                              </span>
                            )}
                          </TableCell>

                          {/* Order Column */}
                          <TableCell className="py-4 font-mono text-sm font-medium text-slate-300">
                            {member.sortOrder}
                          </TableCell>

                          {/* Status Column */}
                          <TableCell className="py-4">
                            {member.role || member.teamName ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                                Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                                <span className="h-2 w-2 rounded-full bg-indigo-400/60" />
                                Inactive
                              </span>
                            )}
                          </TableCell>

                          {/* Actions Column */}
                          <TableCell className="pr-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setDraft({
                                    id: member.id,
                                    name: member.name,
                                    role: member.role,
                                    teamId: member.teamId ?? "",
                                    bio: member.bio,
                                    profileUrl: member.profileUrl ?? "",
                                    linkedinUrl: member.linkedinUrl ?? "",
                                    gradient: member.gradient,
                                    sortOrder: member.sortOrder,
                                    imageUrl: member.imageUrl ?? "",
                                    email: "",
                                    password: "",
                                  })
                                }
                                title={`Edit ${member.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteMember(member)}
                                title={`Remove ${member.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                title="More actions"
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                              >
                                <span className="font-bold tracking-widest text-xs">•••</span>
                              </button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>

                {/* Pagination Footer */}
                <AdminPagination
                  currentPage={memberPage}
                  totalPages={totalMemberPages}
                  totalItems={filteredMembers.length}
                  pageSize={memberPageSize}
                  onPageChange={setMemberPage}
                  entityName="members"
                />
              </div>
            </div>
  );
}
