"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Eye,
  Globe,
  Link2,
  Loader2,
  Lock,
  Mail,
  Pencil,
  Search,
  Settings2,
  Trash2,
  Upload,
  User,
  UserPlus,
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
  uploadImage: (file: File) => Promise<boolean>;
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

function MemberPhoto({
  src,
  name,
  initials,
  gradient,
  size = "sm",
  onClick,
  onLoad,
  onLoadError,
}: {
  src?: string | null;
  name: string;
  initials: string;
  gradient: string;
  size?: "sm" | "lg";
  onClick?: () => void;
  onLoad?: () => void;
  onLoadError?: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const [resolvedSrc, setResolvedSrc] = useState<string | null>(null);
  const loadErrorRef = useRef(onLoadError);
  const loadRef = useRef(onLoad);

  useEffect(() => {
    loadErrorRef.current = onLoadError;
    loadRef.current = onLoad;
  }, [onLoad, onLoadError]);

  useEffect(() => {
    setFailed(false);
    setResolvedSrc(null);

    if (!src) return;

    /* Direct absolute URLs (legacy rows) render as-is. New uploads use a
       same-origin /avatars path; fetch it as a blob so browser image-policy or
       host issues cannot leave a broken <img>. */
    if (!src.startsWith("/")) {
      setResolvedSrc(src);
      return;
    }

    let active = true;
    let objectUrl: string | null = null;

    fetch(src, { credentials: "include" })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setResolvedSrc(objectUrl);
      })
      .catch(() => {
        if (!active) return;
        setFailed(true);
        loadErrorRef.current?.();
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src]);

  const large = size === "lg";
  const label = initials || getInitials(name);
  const fallback = (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-bold text-white shadow-md ring-2",
        large ? "h-14 w-14 text-sm ring-indigo-500/40" : "h-10 w-10 text-xs ring-slate-700/60",
        gradient
          ? `bg-gradient-to-tr ${gradient}`
          : "bg-gradient-to-tr from-indigo-600 to-violet-500",
      )}
    >
      {label || <User className={large ? "h-6 w-6" : "h-4 w-4"} />}
    </div>
  );

  if (!src || !resolvedSrc || failed) return fallback;

  const image = (
    <img
      src={resolvedSrc}
      alt={name || "Member photo"}
      onLoad={() => loadRef.current?.()}
      onError={() => {
        setFailed(true);
        loadErrorRef.current?.();
      }}
      className={cn(
        "shrink-0 rounded-full object-cover shadow-md ring-2 transition-transform",
        large ? "h-14 w-14 ring-indigo-500/40" : "h-10 w-10 ring-slate-700/60",
        onClick && "group-hover:scale-105",
      )}
    />
  );

  if (!onClick) return image;

  return (
    <button
      type="button"
      onClick={onClick}
      className="relative shrink-0 group"
      title={`Preview ${name}'s photo`}
    >
      {image}
    </button>
  );
}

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
  const [photoError, setPhotoError] = useState("");
  const errorRef = useRef<HTMLDivElement>(null);
  const errors = [photoError, formError].filter(Boolean);
  const filtersActive =
    memberQuery.trim().length > 0 || roleFilter !== "all" || teamFilter !== "all";

  const clearFilters = () => {
    setMemberQuery("");
    setRoleFilter("all");
    setTeamFilter("all");
    setMemberPage(1);
  };

  useEffect(() => {
    setPhotoError("");
  }, [draft?.imageUrl]);

  useEffect(() => {
    if (errors.length === 0) return;
    errorRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    errorRef.current?.focus({ preventScroll: true });
  }, [photoError, formError]);

  return (
            <div className="space-y-4">
              {/* Member Edit / Add Modal */}
              {draft && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 dark:bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
                  <div className="relative my-8 w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#111726] shadow-2xl shadow-black/20 dark:shadow-black/50 text-slate-700 dark:text-slate-200">
                    {/* Modal Header */}
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-[#0C121E]/80 px-6 py-5 sm:px-8">
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-200 dark:ring-indigo-500/30 shadow-xs dark:shadow-inner">
                          {draft.id ? <Pencil className="h-5 w-5" /> : <UserPlus className="h-5 w-5" />}
                        </div>
                        <div>
                          <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                            {draft.id ? "Edit Team Member" : "Add New Team Member"}
                          </h2>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {draft.id
                              ? "Update member profile, team assignment and public visibility."
                              : "Add a team member to showcase on the public website."}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDraft(null)}
                        className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 transition-colors hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                        aria-label="Close modal"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Modal Body */}
                    <div className="p-6 sm:p-8 space-y-6 max-h-[calc(100vh-14rem)] overflow-y-auto">
                      {/* Live Profile Preview & Photo Uploader */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-[#0B101B]/75 p-4">
                        <div className="flex items-center gap-4 min-w-0">
                          <MemberPhoto
                            src={draft.imageUrl}
                            name={draft.name}
                            initials={draft.name ? getInitials(draft.name) : ""}
                            gradient={draft.gradient}
                            size="lg"
                            onLoad={() => setPhotoError("")}
                            onLoadError={() =>
                              setPhotoError(
                                "Photo uploaded, but the image could not be displayed. Upload another image or check storage access.",
                              )
                            }
                          />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                              {draft.name.trim() || "New Team Member"}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center rounded-full border border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-medium text-blue-700 dark:text-blue-400">
                                {draft.role || "No role"}
                              </span>
                              {draft.teamId && (
                                <span className="inline-flex items-center rounded-full border border-purple-200 dark:border-purple-500/30 bg-purple-50 dark:bg-purple-500/15 px-2.5 py-0.5 text-[11px] font-medium text-purple-700 dark:text-purple-300">
                                  {orgTeams.find((t) => t.id === draft.teamId)?.name ?? "Team"}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#131B2E] px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors shadow-xs dark:shadow-sm">
                            {uploading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600 dark:text-indigo-400" />
                            ) : (
                              <Upload className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                            )}
                            <span>{uploading ? "Uploading…" : draft.imageUrl ? "Change Photo" : "Upload Photo"}</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = "";
                                if (!file) return;

                                const allowed = [
                                  "image/jpeg",
                                  "image/png",
                                  "image/webp",
                                  "image/gif",
                                ];
                                if (file.type && !allowed.includes(file.type)) {
                                  setPhotoError("Choose a JPG, PNG, WebP or GIF image.");
                                  return;
                                }
                                if (file.size > 5 * 1024 * 1024) {
                                  setPhotoError("Photo must be 5MB or smaller.");
                                  return;
                                }

                                setPhotoError("");
                                void uploadImage(file).then((ok) => {
                                  if (!ok) {
                                    setPhotoError(
                                      "Photo upload failed. Check the form error below and try again.",
                                    );
                                  }
                                });
                              }}
                            />
                          </label>
                          {draft.imageUrl && (
                            <>
                              <button
                                type="button"
                                onClick={() => setPreview(draft.imageUrl)}
                                title="Preview photo"
                                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDraft({ ...draft, imageUrl: "" })}
                                title="Remove photo"
                                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 hover:border-rose-300 dark:hover:border-rose-500/30 transition-colors"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Identity & Assignment */}
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                            Full Name <span className="text-rose-500 dark:text-rose-400">*</span>
                          </label>
                          <Input
                            placeholder="e.g. Sireesha Busani"
                            value={draft.name}
                            autoFocus
                            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                            className="h-10 rounded-xl border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:ring-indigo-500"
                          />
                        </div>

                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Job title</label>
                          <Select
                            value={draft.role || "__none__"}
                            onValueChange={(value) => setDraft({ ...draft, role: value === "__none__" ? "" : value })}
                          >
                            <SelectTrigger className="h-10 rounded-xl border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 text-sm text-slate-900 dark:text-white hover:border-slate-300 dark:hover:border-slate-600">
                              <SelectValue placeholder="Select job title" />
                            </SelectTrigger>
                            <SelectContent className="border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-900 dark:text-white">
                              <SelectItem value="__none__">No job title assigned</SelectItem>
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
                          <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Team / Department</label>
                          <Select
                            value={draft.teamId || "__none__"}
                            onValueChange={(value) =>
                              setDraft({ ...draft, teamId: value === "__none__" ? "" : value })
                            }
                          >
                            <SelectTrigger className="h-10 rounded-xl border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 text-sm text-slate-900 dark:text-white hover:border-slate-300 dark:hover:border-slate-600">
                              <SelectValue placeholder="Select team" />
                            </SelectTrigger>
                            <SelectContent className="border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-900 dark:text-white">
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
                          <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Display Order</label>
                          <Input
                            type="number"
                            placeholder="0"
                            value={draft.sortOrder}
                            onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value) })}
                            className="h-10 rounded-xl border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 font-mono text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:ring-indigo-500"
                          />
                          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Lower numbers appear first in directory.</p>
                        </div>

                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Portfolio URL</label>
                          <div className="relative">
                            <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                            <Input
                              placeholder="https://..."
                              value={draft.profileUrl}
                              onChange={(e) => setDraft({ ...draft, profileUrl: e.target.value })}
                              className="h-10 rounded-xl border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 pl-9 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:ring-indigo-500"
                            />
                          </div>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">LinkedIn URL</label>
                          <div className="relative">
                            <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                            <Input
                              placeholder="https://linkedin.com/in/..."
                              value={draft.linkedinUrl}
                              onChange={(e) => setDraft({ ...draft, linkedinUrl: e.target.value })}
                              className="h-10 rounded-xl border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 pl-9 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:ring-indigo-500"
                            />
                          </div>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Avatar Card Colour Theme</label>
                          <GradientPicker
                            value={draft.gradient}
                            onChange={(gradient) => setDraft({ ...draft, gradient })}
                            className="border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-[#0B101B]/80"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-200">Bio / About</label>
                          <textarea
                            className="flex min-h-[90px] w-full rounded-xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                            placeholder="Brief biography or description of their work and passions..."
                            rows={3}
                            value={draft.bio}
                            onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                          />
                        </div>
                      </div>

                      {/* Optional Login Credentials (Create mode) */}
                      {!draft.id && (
                        <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-[#0C121E]/60 p-4 space-y-3">
                          <div>
                            <p className="text-xs font-semibold text-slate-900 dark:text-white">Portal Login Access (Optional)</p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              Provision login credentials so this team member can sign in to their profile.
                            </p>
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">Login Email</label>
                              <div className="relative">
                                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                                <Input
                                  placeholder="colleague@kavisolutions.in"
                                  value={draft.email}
                                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                                  className="h-10 rounded-xl border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 pl-9 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:ring-indigo-500"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">Login Password</label>
                              <div className="relative">
                                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
                                <Input
                                  type="password"
                                  placeholder="Minimum 8 characters"
                                  value={draft.password}
                                  onChange={(e) => setDraft({ ...draft, password: e.target.value })}
                                  className="h-10 rounded-xl border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#0B101B]/80 pl-9 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus-visible:ring-indigo-500"
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {errors.length > 0 && (
                        <div
                          ref={errorRef}
                          tabIndex={-1}
                          role="alert"
                          aria-live="assertive"
                          className="flex items-start gap-2 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-400 outline-none"
                        >
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                          <div className="space-y-1">
                            {errors.map((error) => (
                              <p key={error}>{error}</p>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Modal Footer */}
                    <div className="flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800/80 bg-slate-50 dark:bg-[#0C121E]/80 px-6 py-4 sm:px-8">
                      <Button
                        variant="outline"
                        onClick={() => setDraft(null)}
                        className="h-10 rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-transparent px-4 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={saveMember}
                        disabled={savingMember || uploading}
                        className="h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-5 text-white font-semibold shadow-lg shadow-indigo-600/25"
                      >
                        {savingMember ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving…
                          </>
                        ) : draft.id ? (
                          "Save Changes"
                        ) : (
                          "Create Member"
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
                searchPlaceholder="Search members, job titles, or teams..."
                filters={
                  <>
                    <Select value={roleFilter} onValueChange={setRoleFilter}>
                      <SelectTrigger className="h-10 w-[130px] sm:w-[150px] rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700">
                        <SelectValue placeholder="All job titles" />
                      </SelectTrigger>
                      <SelectContent className="border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-900 dark:text-white">
                        <SelectItem value="all">All job titles</SelectItem>
                        <SelectItem value="__unassigned__">Unassigned</SelectItem>
                        {roles.map((r) => (
                          <SelectItem key={r.id} value={r.name}>
                            {r.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Select value={teamFilter} onValueChange={setTeamFilter}>
                      <SelectTrigger className="h-10 w-[130px] sm:w-[150px] rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700">
                        <SelectValue placeholder="All teams" />
                      </SelectTrigger>
                      <SelectContent className="border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-900 dark:text-white">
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

                    <Button
                      variant="outline"
                      onClick={clearFilters}
                      disabled={!filtersActive}
                      title="Clear search, job title and team filters"
                      className="h-10 rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-transparent px-3 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white disabled:opacity-40"
                    >
                      <X className="mr-1.5 h-3.5 w-3.5" />
                      Clear filters
                    </Button>
                  </>
                }
              />

              {/* Members Table Card */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111726]/90 overflow-hidden shadow-sm dark:shadow-xl dark:shadow-black/20">
                <Table>
                  <TableHeader className="bg-slate-50 dark:bg-[#0C121E]/60 border-b border-slate-200 dark:border-slate-800/80">
                    <TableRow className="border-slate-200 dark:border-slate-800/80 hover:bg-transparent">
                      <TableHead className="w-[32%] pl-6 py-4 font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Member
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Job title
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Team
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
                    {paginatedMembers.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={6} className="h-36 text-center text-sm text-slate-500 dark:text-slate-400">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <Search className="h-6 w-6 text-slate-400 dark:text-slate-500" />
                            <p className="font-medium text-slate-900 dark:text-white">No team members match your criteria</p>
                            <p className="text-xs text-slate-500">Try clearing your search query or filters.</p>
                            {filtersActive && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="mt-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white"
                                onClick={clearFilters}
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
                          className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors"
                        >
                          {/* Member Column */}
                          <TableCell className="pl-6 py-4">
                            <div className="flex items-center gap-3.5">
                              <MemberPhoto
                                src={member.imageUrl}
                                name={member.name}
                                initials={member.initials}
                                gradient={member.gradient}
                                onClick={
                                  member.imageUrl
                                    ? () => setPreview(member.imageUrl)
                                    : undefined
                                }
                              />
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-slate-900 dark:text-white text-sm">
                                  {member.name}
                                </p>
                                <p className="truncate text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                  {member.email || "No login linked"}
                                </p>
                              </div>
                            </div>
                          </TableCell>

                          {/* Role Column */}
                          <TableCell className="py-4">
                            {member.role ? (
                              <span className="inline-flex items-center rounded-full border border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/15 px-3 py-1 text-xs font-medium text-blue-700 dark:text-blue-400">
                                {member.role}
                              </span>
                            ) : (
                              <span className="inline-flex items-center rounded-full border border-dashed border-slate-300 dark:border-slate-700/80 bg-slate-100/70 dark:bg-slate-800/30 px-3 py-1 text-xs text-slate-500 dark:text-slate-400">
                                Unassigned
                              </span>
                            )}
                          </TableCell>

                          {/* Team Column */}
                          <TableCell className="py-4">
                            {member.teamName ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-200 dark:border-purple-500/30 bg-purple-50 dark:bg-purple-500/15 px-3 py-1 text-xs font-medium text-purple-700 dark:text-purple-300">
                                <Users className="h-3 w-3" />
                                {member.teamName}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-slate-300 dark:border-slate-700/80 bg-slate-100/70 dark:bg-slate-800/30 px-3 py-1 text-xs text-slate-500 dark:text-slate-400">
                                <Settings2 className="h-3 w-3" />
                                No team
                              </span>
                            )}
                          </TableCell>

                          {/* Order Column */}
                          <TableCell className="py-4 font-mono text-sm font-medium text-slate-700 dark:text-slate-300">
                            {member.sortOrder}
                          </TableCell>

                          {/* Status Column */}
                          <TableCell className="py-4">
                            {member.role || member.teamName ? (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                                Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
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
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteMember(member)}
                                title={`Remove ${member.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-slate-800 transition-colors"
                              >
                                <Trash2 className="h-4 w-4" />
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
