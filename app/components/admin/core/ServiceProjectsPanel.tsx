"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";

import { ProjectsSection, type ProjectDraft } from "@/components/admin/core/ProjectsSection";
import { Button } from "@/components/ui/button";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import type { PortfolioService } from "@/lib/portfolio";
import type { Project } from "@/lib/team";

const emptyDraft = (service: PortfolioService): ProjectDraft => ({
  service,
  name: "",
  description: "",
  appLink: "",
  webLink: "",
  projectTypes: [],
  skills: [],
  sortOrder: 0,
});

export function ServiceProjectsPanel({ service }: { service: PortfolioService }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectDraft, setProjectDraft] = useState<ProjectDraft | null>(null);
  const [savingProject, setSavingProject] = useState(false);
  const [projectFormError, setProjectFormError] = useState("");
  const [projectQuery, setProjectQuery] = useState("");
  const [projectTypeFilter, setProjectTypeFilter] = useState<"all" | "App" | "Web" | "live" | "draft">("all");
  const [projectPage, setProjectPage] = useState(1);
  const [projectPageSize, setProjectPageSize] = useState(10);
  const [newSkill, setNewSkill] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await fetch(`/api/projects?service=${encodeURIComponent(service)}`, {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) throw new Error("Could not load projects");
      const data = (await res.json().catch(() => null)) as { projects?: Project[] } | null;
      setProjects(data?.projects ?? []);
    } catch {
      setError("Could not load projects. Try again.");
    }
  }, [service]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const filteredProjects = useMemo(() => {
    const query = projectQuery.trim().toLowerCase();
    return projects.filter((project) => {
      const matchesQuery =
        !query ||
        `${project.name} ${project.description} ${(project.skills || []).join(" ")}`
          .toLowerCase()
          .includes(query);
      const hasLive = Boolean(project.appLink || project.webLink);
      const matchesType =
        projectTypeFilter === "all"
          ? true
          : projectTypeFilter === "live"
            ? hasLive
            : projectTypeFilter === "draft"
              ? !hasLive
              : project.projectTypes.includes(projectTypeFilter);
      return matchesQuery && matchesType;
    });
  }, [projects, projectQuery, projectTypeFilter]);

  const totalProjectPages = Math.max(1, Math.ceil(filteredProjects.length / projectPageSize));
  const paginatedProjects = useMemo(() => {
    const start = (projectPage - 1) * projectPageSize;
    return filteredProjects.slice(start, start + projectPageSize);
  }, [filteredProjects, projectPage, projectPageSize]);

  const saveProject = async () => {
    if (!projectDraft || savingProject) return;
    setSavingProject(true);
    setProjectFormError("");
    setError("");
    setNotice("");

    const isEdit = Boolean(projectDraft.id);
    const hasApp = projectDraft.projectTypes.includes("App");
    const hasWeb = projectDraft.projectTypes.includes("Web");
    const liveLinkType = hasApp && hasWeb ? "both" : hasApp ? "app" : "web";

    try {
      const res = await fetch("/api/projects", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          service,
          name: projectDraft.name,
          description: projectDraft.description,
          appLink: projectDraft.appLink,
          webLink: projectDraft.webLink,
          liveLinkType,
          projectTypes: projectDraft.projectTypes,
          skills: projectDraft.skills,
          sortOrder: projectDraft.sortOrder,
          ...(isEdit ? { id: projectDraft.id } : {}),
        }),
      });

      const data = (await res.json().catch(() => null)) as
        | { error?: string; message?: string }
        | null;

      if (!res.ok) {
        setProjectFormError(data?.error || data?.message || "Failed to save project");
        return;
      }

      setNotice(isEdit ? "Project updated successfully" : "New project added successfully");
      setProjectDraft(null);
      await load();
    } catch {
      setProjectFormError("Could not reach the server. Try again.");
    } finally {
      setSavingProject(false);
    }
  };

  const deleteProject = async (project: Project) => {
    const confirmed = await confirmDialog({
      title: "Delete project?",
      description: `Delete project "${project.name}"? This cannot be undone.`,
      confirmLabel: "Delete project",
      tone: "danger",
    });
    if (!confirmed) return;
    setError("");
    setNotice("");

    try {
      const res = await fetch(`/api/projects?id=${project.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error || "Failed to delete project");
        return;
      }
      setNotice(`Project "${project.name}" deleted`);
      await load();
    } catch {
      setError("Could not reach the server. Try again.");
    }
  };

  return (
    <div className="space-y-4">
      {notice && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}
      <div className="flex justify-end">
        <Button
          onClick={() => {
            setProjectDraft(emptyDraft(service));
            setProjectFormError("");
            setNewSkill("");
          }}
          className="flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" /> Add Project
        </Button>
      </div>
      <ProjectsSection
        projects={projects}
        projectDraft={projectDraft}
        setProjectDraft={setProjectDraft}
        savingProject={savingProject}
        projectFormError={projectFormError}
        saveProject={saveProject}
        deleteProject={deleteProject}
        projectQuery={projectQuery}
        setProjectQuery={(value) => {
          setProjectQuery(value);
          setProjectPage(1);
        }}
        projectTypeFilter={projectTypeFilter}
        setProjectTypeFilter={(value) => {
          setProjectTypeFilter(value);
          setProjectPage(1);
        }}
        projectPage={projectPage}
        setProjectPage={setProjectPage}
        projectPageSize={projectPageSize}
        setProjectPageSize={(value) => {
          setProjectPageSize(value);
          setProjectPage(1);
        }}
        filteredProjects={filteredProjects}
        paginatedProjects={paginatedProjects}
        totalProjectPages={totalProjectPages}
        newSkill={newSkill}
        setNewSkill={setNewSkill}
        onOpenAdd={() => {
          setProjectDraft(emptyDraft(service));
          setProjectFormError("");
          setNewSkill("");
        }}
      />
    </div>
  );
}
