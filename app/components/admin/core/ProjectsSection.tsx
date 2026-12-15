"use client";

import {
  AlertCircle,
  FolderKanban,
  Loader2,
  Pencil,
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
import { COMMON_SKILLS, getInitials, type Project } from "@/lib/team";

export type ProjectDraft = {
  id?: string;
  service?: string;
  name: string;
  description: string;
  appLink: string;
  webLink: string;
  projectTypes: string[];
  skills: string[];
  sortOrder: number;
};

type ProjectsSectionProps = {
  projects: Project[];
  projectDraft: ProjectDraft | null;
  setProjectDraft: (value: ProjectDraft | null) => void;
  savingProject: boolean;
  projectFormError: string;
  saveProject: () => void | Promise<void>;
  deleteProject: (project: Project) => void | Promise<void>;
  projectQuery: string;
  setProjectQuery: (value: string) => void;
  projectTypeFilter: "all" | "App" | "Web" | "live" | "draft";
  setProjectTypeFilter: (value: "all" | "App" | "Web" | "live" | "draft") => void;
  projectPage: number;
  setProjectPage: (value: number) => void;
  projectPageSize: number;
  setProjectPageSize: (value: number) => void;
  filteredProjects: Project[];
  paginatedProjects: Project[];
  totalProjectPages: number;
  newSkill: string;
  setNewSkill: (value: string) => void;
  onOpenAdd: () => void;
};

export function ProjectsSection(props: ProjectsSectionProps) {
  const {
    projects,
    projectDraft,
    setProjectDraft,
    savingProject,
    projectFormError,
    saveProject,
    deleteProject,
    projectQuery,
    setProjectQuery,
    projectTypeFilter,
    setProjectTypeFilter,
    projectPage,
    setProjectPage,
    projectPageSize,
    setProjectPageSize,
    filteredProjects,
    paginatedProjects,
    totalProjectPages,
    newSkill,
    setNewSkill,
  } = props;

  return (
            <div className="space-y-4">
              {/* Project Modal */}
              {projectDraft && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                  <div className="relative my-8 w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-2xl sm:p-8">
                    <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
                      <div>
                        <h2 className="text-lg font-bold text-foreground">
                          {projectDraft.id ? "Edit Project" : "Add New Project"}
                        </h2>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Featured work showcase for the public portfolio.
                        </p>
                      </div>
                      <button
                        onClick={() => setProjectDraft(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">Project Name *</label>
                        <Input
                          placeholder="e.g. NextGen FinTech Platform"
                          value={projectDraft.name}
                          onChange={(e) => setProjectDraft({ ...projectDraft, name: e.target.value })}
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">Description</label>
                        <textarea
                          className="flex min-h-[70px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          placeholder="Describe what the product does and key outcomes achieved..."
                          rows={3}
                          value={projectDraft.description}
                          onChange={(e) => setProjectDraft({ ...projectDraft, description: e.target.value })}
                        />
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">Project Types</label>
                          <div className="flex gap-2">
                            {["App", "Web"].map((type) => {
                              const active = projectDraft.projectTypes.includes(type);
                              return (
                                <button
                                  key={type}
                                  type="button"
                                  onClick={() =>
                                    setProjectDraft({
                                      ...projectDraft,
                                      projectTypes: active
                                        ? projectDraft.projectTypes.filter((t) => t !== type)
                                        : [...projectDraft.projectTypes, type],
                                    })
                                  }
                                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                                    active
                                      ? "border-primary bg-primary/10 text-primary"
                                      : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                                  }`}
                                >
                                  {type}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">Sort Order</label>
                          <Input
                            type="number"
                            value={projectDraft.sortOrder}
                            onChange={(e) => setProjectDraft({ ...projectDraft, sortOrder: Number(e.target.value) })}
                          />
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">App Link URL</label>
                          <Input
                            placeholder="https://apps.apple.com/..."
                            value={projectDraft.appLink}
                            onChange={(e) => setProjectDraft({ ...projectDraft, appLink: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">Web Link URL</label>
                          <Input
                            placeholder="https://mywebsite.com"
                            value={projectDraft.webLink}
                            onChange={(e) => setProjectDraft({ ...projectDraft, webLink: e.target.value })}
                          />
                        </div>
                      </div>

                      {/* Skills Tags */}
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">Technologies & Skills</label>
                        <div className="mb-2.5 flex gap-2">
                          <Input
                            placeholder="Add a technology or skill…"
                            value={newSkill}
                            onChange={(e) => setNewSkill(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key !== "Enter") return;
                              e.preventDefault();
                              const val = newSkill.trim();
                              if (!val) return;
                              setNewSkill("");
                              setProjectDraft(
                                projectDraft.skills.includes(val)
                                  ? projectDraft
                                  : { ...projectDraft, skills: [...projectDraft.skills, val] },
                              );
                            }}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              const val = newSkill.trim();
                              if (!val) return;
                              setNewSkill("");
                              setProjectDraft(
                                projectDraft.skills.includes(val)
                                  ? projectDraft
                                  : { ...projectDraft, skills: [...projectDraft.skills, val] },
                              );
                            }}
                          >
                            Add
                          </Button>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {Array.from(new Set([...COMMON_SKILLS, ...projectDraft.skills])).map((skill) => {
                            const active = projectDraft.skills.includes(skill);
                            return (
                              <button
                                key={skill}
                                type="button"
                                onClick={() =>
                                  setProjectDraft({
                                    ...projectDraft,
                                    skills: active
                                      ? projectDraft.skills.filter((s) => s !== skill)
                                      : [...projectDraft.skills, skill],
                                  })
                                }
                                className={`rounded-md border px-2.5 py-1 text-xs transition-colors ${
                                  active
                                    ? "border-primary/40 bg-primary/10 text-primary font-semibold"
                                    : "border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                                }`}
                              >
                                {skill}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {projectFormError && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{projectFormError}</span>
                      </div>
                    )}

                    <div className="mt-6 flex items-center justify-end gap-3 border-t border-border pt-4">
                      <Button variant="outline" onClick={() => setProjectDraft(null)}>
                        Cancel
                      </Button>
                      <Button onClick={saveProject} disabled={savingProject} className="font-semibold">
                        {savingProject ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Save Project
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Search & Filter Toolbar */}
              <AdminToolbar
                searchQuery={projectQuery}
                onSearchChange={setProjectQuery}
                searchPlaceholder="Search projects, descriptions, or skills..."
                filters={
                  <>
                    <Select
                      value={projectTypeFilter}
                      onValueChange={(v) => setProjectTypeFilter(v as "all" | "App" | "Web" | "live" | "draft")}
                    >
                      <SelectTrigger className="h-10 w-[140px] sm:w-[160px] rounded-xl border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700">
                        <SelectValue placeholder="All projects" />
                      </SelectTrigger>
                      <SelectContent className="border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111726] text-slate-900 dark:text-white">
                        <SelectItem value="all">All projects</SelectItem>
                        <SelectItem value="App">App</SelectItem>
                        <SelectItem value="Web">Web</SelectItem>
                        <SelectItem value="live">Live Deployments</SelectItem>
                        <SelectItem value="draft">Draft / No Link</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select
                      value={String(projectPageSize)}
                      onValueChange={(v) => {
                        setProjectPageSize(Number(v));
                        setProjectPage(1);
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

              {/* Projects Table Card */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111726]/90 overflow-hidden shadow-sm dark:shadow-xl dark:shadow-black/20">
                <Table>
                  <TableHeader className="bg-slate-50 dark:bg-[#0C121E]/60 border-b border-slate-200 dark:border-slate-800/80">
                    <TableRow className="border-slate-200 dark:border-slate-800/80 hover:bg-transparent">
                      <TableHead className="w-[34%] pl-6 py-4 font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Project</TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Types</TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Links</TableHead>
                      <TableHead className="w-20 font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Order</TableHead>
                      <TableHead className="w-28 font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Status</TableHead>
                      <TableHead className="w-32 pr-6 text-right font-semibold text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedProjects.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={6} className="h-36 text-center text-sm text-slate-500 dark:text-slate-400">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <FolderKanban className="h-6 w-6 text-slate-400 dark:text-slate-500" />
                            <p className="font-medium text-slate-900 dark:text-white">
                              {projects.length === 0 ? "No featured projects yet" : "No projects match your criteria"}
                            </p>
                            <p className="text-xs text-slate-500">
                              {projects.length === 0
                                ? "Click Add Project in the top right to create your first showcase."
                                : "Try clearing your search query or filters."}
                            </p>
                            {(projectQuery || projectTypeFilter !== "all") && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="mt-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white"
                                onClick={() => {
                                  setProjectQuery("");
                                  setProjectTypeFilter("all");
                                }}
                              >
                                Clear all filters
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedProjects.map((project) => {
                        const hasLive = Boolean(project.appLink || project.webLink);
                        return (
                          <TableRow key={project.id} className="border-b border-slate-100 dark:border-slate-800/50 hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                            <TableCell className="pl-6 py-4">
                              <div className="flex items-center gap-3.5 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/10 dark:bg-indigo-500/15 text-xs font-bold text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-500/20 dark:ring-indigo-500/25 shadow-sm">
                                  {getInitials(project.name)}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-slate-900 dark:text-white text-sm">{project.name}</p>
                                  <p className="truncate text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-sm">
                                    {project.description || "Portfolio project"}
                                  </p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="py-4">
                              <div className="flex flex-wrap gap-1.5">
                                {project.projectTypes.map((type) => (
                                  <span
                                    key={type}
                                    className="inline-flex items-center rounded-full border border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/15 px-3 py-1 text-xs font-medium text-blue-700 dark:text-blue-400"
                                  >
                                    {type}
                                  </span>
                                ))}
                                {project.projectTypes.length === 0 && (
                                  <span className="inline-flex items-center rounded-full border border-dashed border-slate-300 dark:border-slate-700/80 bg-slate-100/70 dark:bg-slate-800/30 px-3 py-1 text-xs text-slate-500 dark:text-slate-400">
                                    Untyped
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="py-4">
                              <div className="flex flex-col gap-1 text-xs">
                                {project.appLink && (
                                  <a
                                    href={project.appLink}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 hover:underline truncate max-w-[220px]"
                                  >
                                    <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-700 dark:text-slate-300">App</span>
                                    <span className="truncate">{project.appLink}</span>
                                  </a>
                                )}
                                {project.webLink && (
                                  <a
                                    href={project.webLink}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 hover:underline truncate max-w-[220px]"
                                  >
                                    <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-700 dark:text-slate-300">Web</span>
                                    <span className="truncate">{project.webLink}</span>
                                  </a>
                                )}
                                {!project.appLink && !project.webLink && (
                                  <span className="inline-flex items-center rounded-full border border-dashed border-slate-300 dark:border-slate-700/80 bg-slate-100/70 dark:bg-slate-800/30 px-3 py-1 text-xs text-slate-500 dark:text-slate-400 w-fit">
                                    No links
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="py-4 font-mono text-sm font-medium text-slate-700 dark:text-slate-300">
                              {project.sortOrder}
                            </TableCell>
                            <TableCell className="py-4">
                              {hasLive ? (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                  <span className="h-2 w-2 rounded-full bg-emerald-500 dark:bg-emerald-400 shadow-sm shadow-emerald-500/40 dark:shadow-emerald-400/50" />
                                  Live
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                  <span className="h-2 w-2 rounded-full bg-indigo-500/60 dark:bg-indigo-400/60" />
                                  Draft
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="pr-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setNewSkill("");
                                    setProjectDraft({
                                      id: project.id,
                                      service: project.service,
                                      name: project.name,
                                      description: project.description,
                                      appLink: project.appLink,
                                      webLink: project.webLink,
                                      projectTypes: project.projectTypes,
                                      skills: project.skills,
                                      sortOrder: project.sortOrder,
                                    });
                                  }}
                                  title={`Edit ${project.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteProject(project)}
                                  title={`Remove ${project.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const target = project.webLink || project.appLink;
                                    if (target) window.open(target, "_blank", "noopener");
                                  }}
                                  disabled={!hasLive}
                                  title={hasLive ? "Open live link" : "No live link"}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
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
                  currentPage={projectPage}
                  totalPages={totalProjectPages}
                  totalItems={filteredProjects.length}
                  pageSize={projectPageSize}
                  onPageChange={setProjectPage}
                  entityName="projects"
                />
              </div>
            </div>
  );
}
