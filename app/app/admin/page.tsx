/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { useAccess } from "@/lib/access-context";
import { authClient, useAuth } from "@/lib/auth-context";
import GradientPicker from "@/components/GradientPicker";
import SocialPanel from "@/components/admin/SocialPanel";
import { AdminsSection } from "@/components/admin/core/AdminsSection";
import { RolesSection } from "@/components/admin/core/RolesSection";
import { TeamsSection } from "@/components/admin/core/TeamsSection";
import { ProjectsSection } from "@/components/admin/core/ProjectsSection";
import { CertificatesSection } from "@/components/admin/core/CertificatesSection";
import { TeamSection } from "@/components/admin/core/TeamSection";
import { SettingsSection } from "@/components/admin/core/SettingsSection";
import { parseSurveyLeads, type AdminEntry } from "@/lib/admin";
import {
  cumulativeUniqueSkillTrend,
  flatTrend,
  monthlyCumulativeTrend,
  ratioTrend,
  subtractTrend,
} from "@/lib/admin-trends";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { apiErrorMessage } from "@/lib/api-error";
import {
  normalizePageVisibility,
  PUBLIC_PAGES,
  type PageVisibility,
} from "@/lib/public-pages";
import { updatePageVisibilityCache } from "@/lib/use-page-visibility";
import { getInitials, type OrgRole, type OrgTeam, type TeamMember, type Project, type TeamTrends, COMMON_SKILLS } from "@/lib/team";
import {
  CERTIFICATE_TYPE_LABELS,
  CERTIFICATE_TYPE_PREFIXES,
  certificateTypeFromId,
  formatCertificateDate,
  formatCertificatePeriod,
  formatFileSize,
  retypeCertificateId,
  type AdminCertificate,
  type CertificateDraft,
  type CertificateType,
} from "@/lib/certificates";
import {
  emptySurveyorDraft,
  splitCommaList,
  splitCoverageList,
  SURVEYOR_ROLE_LABELS,
  SURVEYOR_ROLES,
  SURVEYOR_STATUS_LABELS,
  SURVEYOR_STATUS_TONES,
  toSurveyorDraft,
  type Surveyor,
  type SurveyorDraft,
  type SurveyorRole,
  type SurveyorStatus,
} from "@/lib/surveyors";
import {
  EMPTY_SURVEY_CONTENT,
  emptySurveyVertical,
  fromSurveyVerticalDraft,
  isSurveyContent,
  toSurveyVerticalDraft,
  withSurveyVerticalCount,
  type SurveyContent,
  type SurveyNetwork,
  type SurveyVerticalDraft,
} from "@/lib/survey-content";
import {
  SURVEY_ENQUIRY_STATUSES,
  SURVEY_ENQUIRY_STATUS_LABELS,
  SURVEY_ENQUIRY_STATUS_TONES,
  type SurveyEnquiry,
  type SurveyEnquiryStatus,
} from "@/lib/survey-enquiries";
import {
  AdminShell,
  AdminKpiRow,
  AdminToolbar,
  AdminPagination,
  type AdminKpiItem,
} from "@/components/admin/shared";
import { ADMIN_SERVICES_GROUP } from "@/lib/admin-nav";
import { Button, buttonVariants } from "@/components/ui/button";
import { confirmDialog } from "@/components/ui/confirm-dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Users,
  BriefcaseBusiness,
  Layers3,
  Layers,
  ShieldCheck,
  KeyRound,
  UserCog,
  Settings2,
  FolderKanban,
  Plus,
  ExternalLink,
  LogOut,
  Search,
  Pencil,
  Eye,
  EyeOff,
  Trash2,
  Sun,
  Moon,
  X,
  AlertCircle,
  CheckCircle2,
  ArrowDown,
  ArrowUp,
  Globe,
  Link2,
  Shield,
  Loader2,
  Upload,
  User,
  UserRound,
  Award,
  RotateCcw,
  Ban,
  CalendarDays,
  ClipboardList,
  BarChart3,
  FileText,
  FileX,
  Sparkles,
  Inbox,
  Download,
  History,
  Mail,
  Save,
} from "lucide-react";

type LocationState = {
  state: string;
  districts: { district: string; places: string[] }[];
};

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

const emptyDraft = (gradient: string): MemberDraft => ({
  name: "",
  role: "",
  teamId: "",
  bio: "",
  profileUrl: "",
  linkedinUrl: "",
  gradient,
  sortOrder: 0,
  imageUrl: "",
  email: "",
  password: "",
});

type ProjectDraft = {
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

const emptyProjectDraft = (): ProjectDraft => ({
  name: "",
  description: "",
  appLink: "",
  webLink: "",
  projectTypes: [],
  skills: [],
  sortOrder: 0,
});

const emptyCertificateDraft = (): CertificateDraft => ({
  id: "",
  type: "fellowship",
  recipientName: "",
  programme: "",
  role: "",
  startDate: "",
  endDate: "",
  issuedOn: new Date().toISOString().slice(0, 10),
  summary: "",
});

/* class-validator messages are written for developers. Translate the ones an
   admin can actually hit into something actionable. */
const friendlyCertificateError = (raw: string): string => {
  if (/must match \/\^KV-/.test(raw)) return "Certificate ID must look like KV-FEL-2026-0001.";
  if (/must be a valid ISO 8601 date/.test(raw)) {
    return "That date does not exist. Check the day and month.";
  }
  if (/must be one of the following values/.test(raw)) {
    return "Choose one of the five certificate types.";
  }
  if (/must be a string|should not be empty/.test(raw)) {
    return "Fill in the required fields before saving.";
  }
  return raw;
};

const sections = [
  { key: "team", label: "Team members", icon: Users, description: "Manage your public team directory and member profiles", permission: "workspace.team" },
  { key: "roles", label: "Job titles", icon: BriefcaseBusiness, description: "Define titles and job responsibilities", permission: "workspace.role_titles" },
  { key: "teams", label: "Teams", icon: Layers3, description: "Organize people into functional teams and departments", permission: "workspace.teams" },
  { key: "projects", label: "Projects", icon: FolderKanban, description: "Manage featured work, tech stacks, and live links", permission: "workspace.projects" },
  { key: "certificates", label: "Certificates", icon: Award, description: "Issue, revoke and reinstate verifiable certificates", permission: "workspace.certificates" },
  { key: "survey", label: "Survey services", icon: BarChart3, description: "Manage the service cards shown on the survey and research page", permission: "service.survey" },
  { key: "surveyors", label: "Surveyors", icon: ClipboardList, description: "Review and verify the field surveyor network", permission: "service.survey" },
  { key: "enquiries", label: "Survey enquiries", icon: Inbox, description: "Client project enquiries from the survey page", permission: "service.survey" },
  { key: "social", label: "Social agent", icon: Sparkles, description: "Connect accounts, manage the image calendar and review published posts", permission: "workspace.social" },
  { key: "admins", label: "Administrators", icon: ShieldCheck, description: "Control workspace access and administrative privileges", permission: "access.admins.manage" },
  { key: "settings", label: "Settings", icon: Settings2, description: "Update company profile and public page metadata", permission: "workspace.settings" },
] as const;

type SectionKey = (typeof sections)[number]["key"];

/* Admin screens are independent: only fetch what the open section renders.
   Shared dashboard data (team/roles/teams) comes from the same /api/team call. */
type LoadScope =
  | "team"
  | "admins"
  | "settings"
  | "projects"
  | "certificates"
  | "surveyors"
  | "enquiries"
  | "pages"
  | "survey"
  | "locations";

const ALL_LOAD_SCOPES: LoadScope[] = [
  "team",
  "admins",
  "settings",
  "projects",
  "certificates",
  "surveyors",
  "enquiries",
  "pages",
  "survey",
  "locations",
];

const SECTION_LOAD_SCOPES: Record<SectionKey, LoadScope[]> = {
  team: ["team"],
  roles: ["team"],
  teams: ["team"],
  projects: ["projects"],
  certificates: ["certificates"],
  survey: ["survey"],
  surveyors: ["surveyors", "locations"],
  enquiries: ["enquiries"],
  social: [],
  admins: ["admins"],
  settings: ["settings", "pages"],
};

const sectionFromSearch = (search: string): SectionKey | null => {
  const requested = new URLSearchParams(search).get("section");
  return requested && sections.some((item) => item.key === requested)
    ? (requested as SectionKey)
    : null;
};

/* Client navigation updates window.location only after the first render, so
   resolve the tab in a layout effect to avoid flashing the default Team tab. */
const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

const WORKSPACE_SECTIONS: SectionKey[] = [
  "teams",
  "team",
  "roles",
  "admins",
  "settings",
];

const SURVEY_SECTIONS: SectionKey[] = ["survey", "surveyors", "enquiries"];

/* Internal leads are stored as one `Name | short note` per line in Settings.
   Mirror the API parser so the admin list reflects saved edits immediately. */
const sectionByKey = (key: SectionKey) =>
  sections.find((item) => item.key === key) ?? sections[0];

/* Public page switches, read from and written to /api/pages. A page is
   unpublished until its switch is on, in which case the route 404s. */
const PAGE_SWITCHES = PUBLIC_PAGES;

const withCookies = (extra: RequestInit = {}): RequestInit => ({
  credentials: "include",
  ...extra,
});

export default function AdminPage() {
  const { session, loading: authLoading } = useAuth();
  const { can, loading: accessLoading, isAdmin: hasAdminAccess } = useAccess();

  const [isAdmin, setIsAdmin] = useState<boolean | null>(() =>
    !accessLoading && hasAdminAccess && Boolean(session) ? true : null,
  );
  const [section, setSection] = useState<SectionKey | null>(null);
  const loadedScopesRef = useRef<Set<LoadScope>>(new Set());
  const [loadedScopes, setLoadedScopes] = useState<LoadScope[]>([]);

  useIsomorphicLayoutEffect(() => {
    const search = new URLSearchParams(window.location.search);
    const requested = search.get("section");
    // Old bookmarks point at the survey tabs that now live on /admin/survey.
    if (requested && SURVEY_SECTIONS.includes(requested as SectionKey)) {
      window.location.replace("/admin/survey");
      return;
    }
    setSection(sectionFromSearch(window.location.search) ?? "team");
  }, []);

  useEffect(() => {
    if (!section || accessLoading) return;
    if (can(sectionByKey(section).permission)) return;
    const next = sections.find((item) => can(item.permission));
    if (next) setSection(next.key);
  }, [accessLoading, section, can]);

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [teamTrends, setTeamTrends] = useState<TeamTrends | null>(null);
  const [memberQuery, setMemberQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [teamFilter, setTeamFilter] = useState("all");
  const [memberPage, setMemberPage] = useState(1);
  const [memberPageSize, setMemberPageSize] = useState(10);

  const [roles, setRoles] = useState<OrgRole[]>([]);
  const [orgTeams, setOrgTeams] = useState<OrgTeam[]>([]);
  const [admins, setAdmins] = useState<AdminEntry[]>([]);
  const [tagline, setTagline] = useState("");
  const [description, setDescription] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [financialEmail, setFinancialEmail] = useState("");
  const [supportEmail, setSupportEmail] = useState("");
  const [surveyOpportunities, setSurveyOpportunities] = useState("");
  const [surveyContent, setSurveyContent] = useState<SurveyContent>(EMPTY_SURVEY_CONTENT);
  const [networkDraft, setNetworkDraft] = useState<SurveyNetwork>(
    EMPTY_SURVEY_CONTENT.network,
  );
  const [surveyPublished, setSurveyPublished] = useState(false);
  const [surveyDraft, setSurveyDraft] = useState<SurveyVerticalDraft | null>(null);
  const [savingSurvey, setSavingSurvey] = useState(false);
  const [surveyError, setSurveyError] = useState("");
  const [pageVisibility, setPageVisibility] = useState<PageVisibility | null>(null);
  const [savingPages, setSavingPages] = useState(false);

  const [projects, setProjects] = useState<Project[]>([]);
  const [projectDraft, setProjectDraft] = useState<ProjectDraft | null>(null);
  const [newSkill, setNewSkill] = useState("");

  const [certificates, setCertificates] = useState<AdminCertificate[]>([]);
  const [certificateDraft, setCertificateDraft] = useState<CertificateDraft | null>(null);
  const [savingCertificate, setSavingCertificate] = useState(false);
  const [certificateError, setCertificateError] = useState("");
  const [certificateQuery, setCertificateQuery] = useState("");
  const [certificateStatusFilter, setCertificateStatusFilter] = useState("all");
  const [revokeTarget, setRevokeTarget] = useState<AdminCertificate | null>(null);
  const [revokeReason, setRevokeReason] = useState("");

  const [surveyors, setSurveyors] = useState<Surveyor[]>([]);
  const [surveyLocations, setSurveyLocations] = useState<LocationState[]>([]);
  const [surveyorView, setSurveyorView] = useState<Surveyor | null>(null);
  const [surveyorDraft, setSurveyorDraft] = useState<SurveyorDraft | null>(null);
  const [coveragePick, setCoveragePick] = useState("");
  const [savingSurveyor, setSavingSurveyor] = useState(false);
  const [surveyorError, setSurveyorError] = useState("");
  const [surveyorQuery, setSurveyorQuery] = useState("");
  const [surveyorStatusFilter, setSurveyorStatusFilter] = useState("all");
  const [surveyorRoleFilter, setSurveyorRoleFilter] = useState("all");
  const [auditSurveyor, setAuditSurveyor] = useState<Surveyor | null>(null);
  const [auditEntries, setAuditEntries] = useState<
    { id: string; action: string; actorEmail: string; detail: string; createdAt: string }[]
  >([]);
  const [auditLoading, setAuditLoading] = useState(false);

  const [enquiries, setEnquiries] = useState<SurveyEnquiry[]>([]);
  const [enquiryView, setEnquiryView] = useState<SurveyEnquiry | null>(null);
  const [enquiryQuery, setEnquiryQuery] = useState("");
  const [enquiryStatusFilter, setEnquiryStatusFilter] = useState("all");
  const [enquiryDraft, setEnquiryDraft] = useState<SurveyEnquiry | null>(null);
  const [savingEnquiry, setSavingEnquiry] = useState(false);
  const [enquiryError, setEnquiryError] = useState("");

  const [draft, setDraft] = useState<MemberDraft | null>(null);
  const [savingMember, setSavingMember] = useState(false);
  const [savingProject, setSavingProject] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState("");
  const [projectFormError, setProjectFormError] = useState("");

  const [roleQuery, setRoleQuery] = useState("");
  const [roleUsageFilter, setRoleUsageFilter] = useState<"all" | "assigned" | "unassigned">("all");
  const [rolePage, setRolePage] = useState(1);
  const [rolePageSize, setRolePageSize] = useState(10);
  const [roleDraft, setRoleDraft] = useState<{ id?: string; name: string } | null>(null);
  const [savingRole, setSavingRole] = useState(false);
  const [roleFormError, setRoleFormError] = useState("");

  const [teamQuery, setTeamQuery] = useState("");
  const [teamUsageFilter, setTeamUsageFilter] = useState<"all" | "assigned" | "unassigned">("all");
  const [orgTeamPage, setOrgTeamPage] = useState(1);
  const [orgTeamPageSize, setOrgTeamPageSize] = useState(10);
  const [teamDraft, setTeamDraft] = useState<{ id?: string; name: string } | null>(null);
  const [savingTeam, setSavingTeam] = useState(false);
  const [teamFormError, setTeamFormError] = useState("");

  const [projectQuery, setProjectQuery] = useState("");
  const [projectTypeFilter, setProjectTypeFilter] = useState<"all" | "App" | "Web" | "live" | "draft">("all");
  const [projectPage, setProjectPage] = useState(1);
  const [projectPageSize, setProjectPageSize] = useState(10);

  const [certPage, setCertPage] = useState(1);
  const [certPageSize, setCertPageSize] = useState(10);

  const [settingsPageQuery, setSettingsPageQuery] = useState("");
  const [settingsPageStatusFilter, setSettingsPageStatusFilter] = useState<"all" | "published" | "hidden">("all");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const [preview, setPreview] = useState<string | null>(null);

  const filteredMembers = useMemo(() => {
    return members.filter((member) => {
      const matchesQuery = `${member.name} ${member.role} ${member.teamName ?? ""}`
        .toLowerCase()
        .includes(memberQuery.trim().toLowerCase());
      const matchesRole = roleFilter === "all" || (roleFilter === "__unassigned__" ? !member.role : member.role === roleFilter);
      const matchesTeam = teamFilter === "all" || (teamFilter === "__unassigned__" ? !member.teamId : member.teamId === teamFilter);
      return matchesQuery && matchesRole && matchesTeam;
    });
  }, [members, memberQuery, roleFilter, teamFilter]);

  useEffect(() => {
    setMemberPage(1);
  }, [memberQuery, roleFilter, teamFilter]);

  const totalMemberPages = Math.max(1, Math.ceil(filteredMembers.length / memberPageSize));
  const paginatedMembers = useMemo(() => {
    const start = (memberPage - 1) * memberPageSize;
    return filteredMembers.slice(start, start + memberPageSize);
  }, [filteredMembers, memberPage, memberPageSize]);

  const exportMembersCsv = () => {
    const headers = ["Name", "Email", "Role", "Team", "Order", "Profile URL", "LinkedIn URL"];
    const rows = filteredMembers.map((m) => [
      m.name,
      m.email || "",
      m.role || "Unassigned",
      m.teamName || "No team",
      m.sortOrder,
      m.profileUrl || "",
      m.linkedinUrl || "",
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kavi-team-members-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  const filteredRoles = useMemo(() => {
    const query = roleQuery.trim().toLowerCase();
    return roles.filter((role) => {
      const matchesQuery = !query || role.name.toLowerCase().includes(query);
      const memberCount = members.filter((m) => m.role === role.name).length;
      const matchesUsage =
        roleUsageFilter === "all" ||
        (roleUsageFilter === "assigned" ? memberCount > 0 : memberCount === 0);
      return matchesQuery && matchesUsage;
    });
  }, [roles, members, roleQuery, roleUsageFilter]);

  useEffect(() => {
    setRolePage(1);
  }, [roleQuery, roleUsageFilter]);

  const totalRolePages = Math.max(1, Math.ceil(filteredRoles.length / rolePageSize));
  const paginatedRoles = useMemo(() => {
    const start = (rolePage - 1) * rolePageSize;
    return filteredRoles.slice(start, start + rolePageSize);
  }, [filteredRoles, rolePage, rolePageSize]);

  const exportRolesCsv = () => {
    const headers = ["Role", "Assigned Members", "Order", "Status"];
    const rows = filteredRoles.map((r) => {
      const count = members.filter((m) => m.role === r.name).length;
      return [r.name, count, r.sortOrder, count > 0 ? "Active" : "Unassigned"];
    });
    const csvContent = [
      headers.join(","),
      ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kavi-roles-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  const filteredOrgTeams = useMemo(() => {
    const query = teamQuery.trim().toLowerCase();
    return orgTeams.filter((team) => {
      const matchesQuery = !query || team.name.toLowerCase().includes(query);
      const memberCount = members.filter((m) => m.teamId === team.id).length;
      const matchesUsage =
        teamUsageFilter === "all" ||
        (teamUsageFilter === "assigned" ? memberCount > 0 : memberCount === 0);
      return matchesQuery && matchesUsage;
    });
  }, [orgTeams, members, teamQuery, teamUsageFilter]);

  useEffect(() => {
    setOrgTeamPage(1);
  }, [teamQuery, teamUsageFilter]);

  const totalOrgTeamPages = Math.max(1, Math.ceil(filteredOrgTeams.length / orgTeamPageSize));
  const paginatedOrgTeams = useMemo(() => {
    const start = (orgTeamPage - 1) * orgTeamPageSize;
    return filteredOrgTeams.slice(start, start + orgTeamPageSize);
  }, [filteredOrgTeams, orgTeamPage, orgTeamPageSize]);

  const exportTeamsCsv = () => {
    const headers = ["Team", "Assigned Members", "Order", "Status"];
    const rows = filteredOrgTeams.map((t) => {
      const count = members.filter((m) => m.teamId === t.id).length;
      return [t.name, count, t.sortOrder, count > 0 ? "Active" : "Unassigned"];
    });
    const csvContent = [
      headers.join(","),
      ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kavi-teams-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  const filteredProjects = useMemo(() => {
    const query = projectQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesQuery =
        !query ||
        `${p.name} ${p.description} ${(p.skills || []).join(" ")}`.toLowerCase().includes(query);
      const hasLive = Boolean(p.appLink || p.webLink);
      const matchesType =
        projectTypeFilter === "all"
          ? true
          : projectTypeFilter === "live"
            ? hasLive
            : projectTypeFilter === "draft"
              ? !hasLive
              : p.projectTypes.includes(projectTypeFilter);
      return matchesQuery && matchesType;
    });
  }, [projects, projectQuery, projectTypeFilter]);

  useEffect(() => {
    setProjectPage(1);
  }, [projectQuery, projectTypeFilter]);

  const totalProjectPages = Math.max(1, Math.ceil(filteredProjects.length / projectPageSize));
  const paginatedProjects = useMemo(() => {
    const start = (projectPage - 1) * projectPageSize;
    return filteredProjects.slice(start, start + projectPageSize);
  }, [filteredProjects, projectPage, projectPageSize]);

  const exportProjectsCsv = () => {
    const headers = ["Project", "Description", "Types", "App Link", "Web Link", "Order"];
    const rows = filteredProjects.map((p) => [
      p.name,
      p.description,
      p.projectTypes.join(" / "),
      p.appLink || "",
      p.webLink || "",
      p.sortOrder,
    ]);
    const csvContent = [
      headers.join(","),
      ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kavi-projects-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  // Team KPI Items
  const teamKpiItems: AdminKpiItem[] = useMemo(() => {
    const total = members.length;
    const assigned = members.filter((m) => Boolean(m.role || m.teamId)).length;
    const unassigned = Math.max(0, total - assigned);
    const teamsCount = orgTeams.length;

    return [
      { label: "Total Members", value: total, trend: teamTrends?.members, icon: Users, color: "purple" },
      { label: "Assigned", value: assigned, trend: teamTrends?.assigned, icon: CheckCircle2, color: "emerald" },
      { label: "Unassigned", value: unassigned, trend: teamTrends?.unassigned, icon: UserRound, color: "amber" },
      { label: "Teams", value: teamsCount, trend: teamTrends?.teams, icon: Layers, color: "cyan" },
    ];
  }, [members, orgTeams, teamTrends]);

  // Roles KPI Items
  const rolesKpiItems: AdminKpiItem[] = useMemo(() => {
    const total = roles.length;
    const assignedRoles = roles.filter((r) => members.some((m) => m.role === r.name));
    const assigned = assignedRoles.length;
    const unassigned = Math.max(0, total - assigned);
    const activeHolders = members.filter((m) => Boolean(m.role)).length;

    const totalTrend = monthlyCumulativeTrend(roles.map((role) => role.createdAt));
    const assignedTrend = monthlyCumulativeTrend(
      assignedRoles.map((role) => role.createdAt),
    );

    return [
      { label: "Total Job Titles", value: total, trend: totalTrend, icon: Shield, color: "purple" },
      { label: "Assigned Job Titles", value: assigned, trend: assignedTrend, icon: CheckCircle2, color: "emerald" },
      { label: "Unassigned Job Titles", value: unassigned, trend: subtractTrend(totalTrend, assignedTrend), icon: UserRound, color: "amber" },
      {
        label: "Job Title Holders",
        value: activeHolders,
        trend: monthlyCumulativeTrend(
          members.filter((member) => Boolean(member.role)).map((member) => member.createdAt),
        ),
        icon: Users,
        color: "cyan",
      },
    ];
  }, [roles, members]);

  // Teams KPI Items
  const teamsKpiItems: AdminKpiItem[] = useMemo(() => {
    const total = orgTeams.length;
    const assigned = members.filter((m) => Boolean(m.teamId)).length;
    const unassigned = Math.max(0, members.length - assigned);
    const avgSize = total > 0 ? (assigned / total).toFixed(1) : "0";

    const assignedTrend = monthlyCumulativeTrend(
      members.filter((member) => Boolean(member.teamId)).map((member) => member.createdAt),
    );
    const totalMembersTrend = teamTrends?.members ?? [];

    return [
      { label: "Total Teams", value: total, trend: teamTrends?.teams, icon: Layers3, color: "purple" },
      { label: "Assigned Members", value: assigned, trend: assignedTrend, icon: CheckCircle2, color: "emerald" },
      {
        label: "Unassigned",
        value: unassigned,
        trend: subtractTrend(totalMembersTrend, assignedTrend),
        icon: UserRound,
        color: "amber",
      },
      {
        label: "Avg Pod Size",
        value: avgSize,
        trend: ratioTrend(assignedTrend, teamTrends?.teams ?? []),
        icon: Users,
        color: "cyan",
      },
    ];
  }, [orgTeams, members, teamTrends]);

  // Projects KPI Items
  const projectsKpiItems: AdminKpiItem[] = useMemo(() => {
    const total = projects.length;
    const liveProjects = projects.filter((p) => p.appLink || p.webLink);
    const techSkills = new Set(projects.flatMap((p) => p.skills || [])).size;
    const appProjects = projects.filter((p) => p.projectTypes?.includes("App"));

    return [
      {
        label: "Total Projects",
        value: total,
        trend: monthlyCumulativeTrend(projects.map((project) => project.createdAt)),
        icon: FolderKanban,
        color: "purple",
      },
      {
        label: "Live Deployments",
        value: liveProjects.length,
        trend: monthlyCumulativeTrend(liveProjects.map((project) => project.createdAt)),
        icon: CheckCircle2,
        color: "emerald",
      },
      {
        label: "Tech Stacks",
        value: techSkills,
        trend: cumulativeUniqueSkillTrend(projects),
        icon: Sparkles,
        color: "amber",
      },
      {
        label: "App Platforms",
        value: appProjects.length,
        trend: monthlyCumulativeTrend(appProjects.map((project) => project.createdAt)),
        icon: Layers,
        color: "cyan",
      },
    ];
  }, [projects]);

  // Certificates KPI Items
  const certKpiItems: AdminKpiItem[] = useMemo(() => {
    const activeCertificates = certificates.filter((c) => c.status === "issued");
    const revokedCertificates = certificates.filter((c) => c.status === "revoked");
    const pdfCertificates = certificates.filter((c) => c.hasPdf);

    return [
      {
        label: "Total Issued",
        value: certificates.length,
        trend: monthlyCumulativeTrend(certificates.map((certificate) => certificate.createdAt)),
        icon: Award,
        color: "purple",
      },
      {
        label: "Active Stamped",
        value: activeCertificates.length,
        trend: monthlyCumulativeTrend(
          activeCertificates.map((certificate) => certificate.createdAt),
        ),
        icon: CheckCircle2,
        color: "emerald",
      },
      {
        label: "Revoked",
        value: revokedCertificates.length,
        trend: monthlyCumulativeTrend(
          revokedCertificates.map(
            (certificate) => certificate.revokedOn ?? certificate.createdAt,
          ),
        ),
        icon: Ban,
        color: "rose",
      },
      {
        label: "PDF Verified",
        value: pdfCertificates.length,
        trend: monthlyCumulativeTrend(
          pdfCertificates.map((certificate) => certificate.createdAt),
        ),
        icon: FileText,
        color: "cyan",
      },
    ];
  }, [certificates]);

  const downloadCertificatesCsv = () => {
    const headers = ["ID", "Recipient", "Type", "Status", "Issued On", "Has PDF"];
    const rows = filteredCertificates.map((c) => [
      c.id,
      c.recipient,
      c.type,
      c.status,
      c.issuedOn,
      c.hasPdf ? "Yes" : "No",
    ]);
    const csvContent = [headers.join(","), ...rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kavi-certificates-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  // Admins KPI Items
  const adminsKpiItems: AdminKpiItem[] = useMemo(() => {
    const envAdmins = admins.filter((a) => a.source === "env");
    const dbAdmins = admins.filter((a) => a.source === "db");
    const envBaseline = envAdmins.map(() => new Date(0).toISOString());

    return [
      {
        label: "Total Admins",
        value: admins.length,
        trend: monthlyCumulativeTrend([
          ...envBaseline,
          ...dbAdmins.map((admin) => admin.createdAt),
        ]),
        icon: ShieldCheck,
        color: "purple",
      },
      {
        label: "Env Allowlist",
        value: envAdmins.length,
        trend: flatTrend(envAdmins.length),
        icon: CheckCircle2,
        color: "emerald",
      },
      {
        label: "Database Admins",
        value: dbAdmins.length,
        trend: monthlyCumulativeTrend(dbAdmins.map((admin) => admin.createdAt)),
        icon: Layers,
        color: "amber",
      },
      { label: "Access Security", value: "Strict", icon: Shield, color: "cyan" },
    ];
  }, [admins]);

  // Settings KPI Items & Live Pages Filter
  const settingsKpiItems: AdminKpiItem[] = useMemo(() => {
    const publishedCount = PAGE_SWITCHES.filter((item) => pageVisibility?.[item.key] === true).length;
    const opportunityCount = parseSurveyLeads(surveyOpportunities).length;

    return [
      {
        label: "Published Pages",
        value: `${publishedCount} / ${PAGE_SWITCHES.length}`,
        note: "Public route switches",
        icon: Globe,
        color: "emerald",
      },
      {
        label: "Support Email",
        value: supportEmail.trim() ? "Configured" : "Not Set",
        note: supportEmail.trim() || "Enquiry recipient",
        icon: Mail,
        color: "purple",
      },
      {
        label: "Survey Leads",
        value: opportunityCount,
        note: "Exploratory pipeline",
        icon: BriefcaseBusiness,
        color: "amber",
      },
      {
        label: "Directory Bio",
        value: tagline.trim() ? "Active" : "Draft",
        note: "Team page metadata",
        icon: Settings2,
        color: "cyan",
      },
    ];
  }, [pageVisibility, surveyOpportunities, supportEmail, tagline]);

  const filteredPageSwitches = useMemo(() => {
    const q = settingsPageQuery.trim().toLowerCase();
    return PAGE_SWITCHES.filter((item) => {
      const enabled = pageVisibility?.[item.key] ?? false;
      const matchesQuery =
        !q || `${item.label} ${item.href} ${item.blurb}`.toLowerCase().includes(q);
      const matchesStatus =
        settingsPageStatusFilter === "all" ||
        (settingsPageStatusFilter === "published" ? enabled : !enabled);
      return matchesQuery && matchesStatus;
    });
  }, [settingsPageQuery, settingsPageStatusFilter, pageVisibility]);

  const exportSettingsJson = () => {
    const payload = {
      tagline,
      description,
      supportEmail,
      surveyOpportunities: parseSurveyLeads(surveyOpportunities),
      pages: pageVisibility,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kavi-settings-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
  };

  const filteredCertificates = useMemo(() => {
    const query = certificateQuery.trim().toLowerCase();

    return certificates.filter((certificate) => {
      const matchesQuery =
        !query ||
        `${certificate.id} ${certificate.recipient} ${certificate.programme ?? ""} ${certificate.title}`
          .toLowerCase()
          .includes(query);

      const matchesStatus =
        certificateStatusFilter === "all"
          ? // "All statuses" means the live register: deleted rows only show
            // under their own filter, so the default view matches production.
            !certificate.deletedAt
          : certificateStatusFilter === "deleted"
            ? Boolean(certificate.deletedAt)
            : !certificate.deletedAt && certificate.status === certificateStatusFilter;

      return matchesQuery && matchesStatus;
    });
  }, [certificates, certificateQuery, certificateStatusFilter]);

  const deletedCertificateCount = useMemo(
    () => certificates.filter((certificate) => certificate.deletedAt).length,
    [certificates],
  );

  useEffect(() => {
    setCertPage(1);
  }, [certificateQuery, certificateStatusFilter]);

  const totalCertPages = Math.max(1, Math.ceil(filteredCertificates.length / certPageSize));
  const paginatedCertificates = useMemo(() => {
    const start = (certPage - 1) * certPageSize;
    return filteredCertificates.slice(start, start + certPageSize);
  }, [filteredCertificates, certPage, certPageSize]);

  const filteredSurveyors = useMemo(() => {
    const query = surveyorQuery.trim().toLowerCase();

    return surveyors.filter((surveyor) => {
      const matchesQuery =
        !query ||
        `${surveyor.name} ${surveyor.email} ${surveyor.role} ${surveyor.location} ${surveyor.coverage.join(" ")} ${surveyor.languages.join(" ")}`
          .toLowerCase()
          .includes(query);
      const matchesStatus =
        surveyorStatusFilter === "all" || surveyor.status === surveyorStatusFilter;
      const matchesRole =
        surveyorRoleFilter === "all" || surveyor.role === surveyorRoleFilter;
      return matchesQuery && matchesStatus && matchesRole;
    });
  }, [surveyors, surveyorQuery, surveyorStatusFilter, surveyorRoleFilter]);

  const locationOptions = useMemo(
    () =>
      surveyLocations.flatMap((group) =>
        group.districts.flatMap((district) =>
          district.places.map((place) => ({
            value: `${place}, ${district.district}, ${group.state}`,
            label: `${place} · ${district.district}`,
            group: group.state,
          })),
        ),
      ),
    [surveyLocations],
  );

  const surveyorStatusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const surveyor of surveyors) {
      counts[surveyor.status] = (counts[surveyor.status] ?? 0) + 1;
    }
    return counts;
  }, [surveyors]);

  const filteredEnquiries = useMemo(() => {
    const query = enquiryQuery.trim().toLowerCase();

    return enquiries.filter((enquiry) => {
      const matchesQuery =
        !query ||
        `${enquiry.name} ${enquiry.email} ${enquiry.organisation} ${enquiry.service}`
          .toLowerCase()
          .includes(query);
      const matchesStatus =
        enquiryStatusFilter === "all" || enquiry.status === enquiryStatusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [enquiries, enquiryQuery, enquiryStatusFilter]);

  const enquiryStatusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const enquiry of enquiries) {
      counts[enquiry.status] = (counts[enquiry.status] ?? 0) + 1;
    }
    return counts;
  }, [enquiries]);

  const revokedCertificateCount = useMemo(
    () =>
      certificates.filter((certificate) => !certificate.deletedAt && certificate.status === "revoked")
        .length,
    [certificates],
  );

  const certificateDraftIsRevoked = useMemo(() => {
    if (!certificateDraft) return false;
    const id = certificateDraft.id.trim().toUpperCase();
    return certificates.some(
      (certificate) => certificate.id === id && certificate.status === "revoked",
    );
  }, [certificates, certificateDraft]);

  const certificateDraftIsDeleted = useMemo(() => {
    if (!certificateDraft) return false;
    const id = certificateDraft.id.trim().toUpperCase();
    return certificates.some(
      (certificate) => certificate.id === id && Boolean(certificate.deletedAt),
    );
  }, [certificates, certificateDraft]);

  const markScopesLoaded = useCallback((scopes: LoadScope[]) => {
    for (const scope of scopes) loadedScopesRef.current.add(scope);
    setLoadedScopes(Array.from(loadedScopesRef.current));
  }, []);

  const loadAll = useCallback(async (scopes: LoadScope[] = ALL_LOAD_SCOPES) => {
    const requested = new Set(scopes);
    const want = (scope: LoadScope) => requested.has(scope);

    const [teamRes, adminsRes, settingsRes, projectsRes, certificatesRes, surveyorsRes, enquiriesRes, pagesRes, surveyContentRes, locationsRes] = await Promise.all([
      want("team") ? fetch("/api/team", withCookies()) : null,
      want("admins") ? fetch("/api/admins", withCookies()) : null,
      want("settings") ? fetch("/api/settings", withCookies()) : null,
      want("projects") ? fetch("/api/projects", withCookies()) : null,
      want("certificates") ? fetch("/api/certificates?includeDeleted=true", withCookies()) : null,
      want("surveyors") ? fetch("/api/surveyors", withCookies()) : null,
      want("enquiries") ? fetch("/api/survey/enquiries", withCookies()) : null,
      want("pages") ? fetch("/api/pages", withCookies()) : null,
      want("survey") ? fetch("/api/survey/content", withCookies()) : null,
      want("locations") ? fetch("/api/locations", withCookies()) : null,
    ]);

    if ([teamRes, adminsRes, settingsRes, projectsRes, certificatesRes, surveyorsRes, enquiriesRes, pagesRes, surveyContentRes, locationsRes].some((res) => res?.status === 401)) {
      setIsAdmin(false);
      return;
    }

    const parseJson = async (res: Response | null) => {
      if (!res?.ok) return null;
      return res.json().catch(() => null);
    };

    const teamData = await parseJson(teamRes);
    const adminsData = await parseJson(adminsRes);
    const settingsData = await parseJson(settingsRes);
    const projectsData = await parseJson(projectsRes);
    const certificatesData = await parseJson(certificatesRes);
    const surveyorsData = await parseJson(surveyorsRes);
    const enquiriesData = await parseJson(enquiriesRes);
    const pagesData = await parseJson(pagesRes);
    const surveyContentData = await parseJson(surveyContentRes);
    const locationsData = await parseJson(locationsRes);

    setIsAdmin(true);
    if (teamData) {
      setMembers(teamData.members ?? []);
      setTeamTrends(teamData.trends ?? null);
      setRoles(teamData.roles ?? []);
      setOrgTeams(teamData.teams ?? []);
    }
    if (adminsData) setAdmins(adminsData.admins ?? []);
    if (projectsData) setProjects(projectsData.projects ?? []);
    if (certificatesData) setCertificates(certificatesData.certificates ?? []);
    if (surveyorsData) setSurveyors(surveyorsData.surveyors ?? []);
    if (locationsData) {
      setSurveyLocations(Array.isArray(locationsData.locations) ? locationsData.locations : []);
    }
    if (enquiriesData) setEnquiries(enquiriesData.enquiries ?? []);
    if (settingsData) {
      setTagline(settingsData.settings?.tagline ?? "");
      setDescription(settingsData.settings?.description ?? "");
      setContactEmail(settingsData.settings?.contactEmail ?? "");
      setFinancialEmail(settingsData.settings?.financialEmail ?? "");
      setSupportEmail(settingsData.settings?.supportEmail ?? "");
      setSurveyOpportunities(settingsData.settings?.surveyOpportunities ?? "");
    }
    if (surveyContentData) {
      const nextSurveyContent = isSurveyContent(surveyContentData.content)
        ? surveyContentData.content
        : EMPTY_SURVEY_CONTENT;
      setSurveyPublished(isSurveyContent(surveyContentData.content));
      setSurveyContent(nextSurveyContent);
      setNetworkDraft(nextSurveyContent.network);
    }
    if (pagesData) {
      const nextPageVisibility = pagesData.pages
        ? normalizePageVisibility(pagesData.pages)
        : null;
      setPageVisibility(nextPageVisibility);
      updatePageVisibilityCache(nextPageVisibility);
    }
    markScopesLoaded(scopes);
  }, [markScopesLoaded]);

  const initialize = useCallback(
    async (hasSession: boolean, targetSection: SectionKey) => {
      if (!hasSession || !hasAdminAccess) {
        setIsAdmin(false);
        return;
      }
      setIsAdmin(true);
      const missingScopes = SECTION_LOAD_SCOPES[targetSection].filter(
        (scope) => !loadedScopesRef.current.has(scope),
      );
      if (missingScopes.length === 0) return;
      try {
        await loadAll(missingScopes);
      } catch {
        setActionError("Could not load this section. Refresh and try again.");
      }
    },
    [loadAll, hasAdminAccess],
  );

  useEffect(() => {
    if (!section || authLoading || accessLoading) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async loader updates state after awaits
    void initialize(Boolean(session), section);
  }, [authLoading, accessLoading, session, section, initialize]);

  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (!draft && !roleDraft && !teamDraft && !projectDraft && !preview && !certificateDraft && !revokeTarget && !surveyorDraft && !surveyorView && !enquiryView && !surveyDraft) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [draft, roleDraft, teamDraft, projectDraft, preview, certificateDraft, revokeTarget, surveyorDraft, surveyorView, enquiryView, surveyDraft]);

  const selectSection = (key: string) => {
    if (!sections.some((item) => item.key === key)) return;
    const sectionKey = key as SectionKey;
    setSection(sectionKey);
    const url = new URL(window.location.href);
    url.searchParams.set("section", sectionKey);
    window.history.replaceState(null, "", url.toString());
  };

  const saveMember = async () => {
    if (!draft || savingMember) return;
    setSavingMember(true);
    setFormError("");

    const isEdit = Boolean(draft.id);

    const res = await fetch(isEdit ? `/api/team/${draft.id}` : "/api/team", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        name: draft.name,
        role: draft.role,
        teamId: draft.teamId || null,
        bio: draft.bio,
        profileUrl: draft.profileUrl,
        linkedinUrl: draft.linkedinUrl,
        gradient: draft.gradient,
        sortOrder: draft.sortOrder,
        imageUrl: draft.imageUrl,
        ...(isEdit ? {} : { email: draft.email, password: draft.password }),
      }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      setFormError(apiErrorMessage(data, "Failed to save member"));
      setSavingMember(false);
      return;
    }

    setNotice(isEdit ? "Team member updated successfully" : "New member added to team");
    setDraft(null);
    setSavingMember(false);
    await loadAll();
  };

  const saveProject = async () => {
    if (!projectDraft || savingProject) return;
    setSavingProject(true);
    setProjectFormError("");

    const isEdit = Boolean(projectDraft.id);

    const hasApp = projectDraft.projectTypes.includes("App");
    const hasWeb = projectDraft.projectTypes.includes("Web");
    const liveLinkType = hasApp && hasWeb ? "both" : hasApp ? "app" : "web";

    // ProjectsController exposes a single @Patch() route; the id travels in the body.
    const res = await fetch("/api/projects", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        service: projectDraft.service,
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

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      setProjectFormError(data?.error || "Failed to save project");
      setSavingProject(false);
      return;
    }

    setNotice(isEdit ? "Project updated successfully" : "New project added successfully");
    setProjectDraft(null);
    setSavingProject(false);
    await loadAll();
  };

  const deleteProject = async (project: Project) => {
    const confirmed = await confirmDialog({
      title: "Delete project?",
      description: `Delete project "${project.name}"? This cannot be undone.`,
      confirmLabel: "Delete project",
      tone: "danger",
    });
    if (!confirmed) return;
    setActionError("");

    const res = await fetch(`/api/projects?id=${project.id}`, { method: "DELETE", credentials: "include" });

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setActionError(data?.error || "Failed to delete project");
      return;
    }

    setNotice(`Project "${project.name}" deleted`);
    await loadAll();
  };

  const deleteMember = async (member: TeamMember) => {
    const confirmed = await confirmDialog({
      title: "Remove team member?",
      description: `Remove ${member.name} from the team directory?`,
      confirmLabel: "Remove member",
      tone: "danger",
    });
    if (!confirmed) return;
    setActionError("");

    const res = await fetch(`/api/team/${member.id}`, { method: "DELETE", credentials: "include" });

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setActionError(data?.error || "Failed to remove member");
      return;
    }

    setNotice(`${member.name} removed from team`);
    await loadAll();
  };

  const saveCertificate = async () => {
    if (!certificateDraft || savingCertificate) return;
    setSavingCertificate(true);
    setCertificateError("");

    const normalizedId = certificateDraft.id.trim().toUpperCase();
    const isEdit = certificates.some((certificate) => certificate.id === normalizedId);

    if (!/^KV-(FEL|VOL|INT|MEN|EXP)-\d{4}-\d{4}$/.test(normalizedId)) {
      setCertificateError("Certificate ID must look like KV-FEL-2026-0001.");
      setSavingCertificate(false);
      return;
    }

    if (!certificateDraft.recipientName.trim()) {
      setCertificateError("Recipient name is required.");
      setSavingCertificate(false);
      return;
    }

    if (!certificateDraft.issuedOn) {
      setCertificateError("Issue date is required.");
      setSavingCertificate(false);
      return;
    }

    const res = await fetch("/api/certificates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        id: normalizedId,
        service: certificateDraft.service,
        type: certificateDraft.type,
        recipientName: certificateDraft.recipientName,
        programme: certificateDraft.programme,
        role: certificateDraft.role,
        startDate: certificateDraft.startDate || undefined,
        endDate: certificateDraft.endDate || undefined,
        issuedOn: certificateDraft.issuedOn,
        summary: certificateDraft.summary,
      }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      const raw = Array.isArray(data?.message) ? data.message.join(" · ") : data?.message;
      setCertificateError(
        raw ? friendlyCertificateError(raw) : data?.error || "Failed to save certificate",
      );
      setSavingCertificate(false);
      return;
    }

    setNotice(isEdit ? "Certificate record updated" : "Certificate issued and now verifiable");
    setCertificateDraft(null);
    setSavingCertificate(false);
    await loadAll();
  };

  const confirmRevoke = async () => {
    if (!revokeTarget) return;
    setActionError("");

    const res = await fetch("/api/certificates/revoke", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ id: revokeTarget.id, reason: revokeReason }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      const message = Array.isArray(data?.message) ? data.message.join(" · ") : data?.message;
      setActionError(message ? friendlyCertificateError(message) : "Failed to revoke certificate");
      return;
    }

    setRevokeTarget(null);
    setRevokeReason("");
    setNotice(`${revokeTarget.id} revoked — public verification now shows it as invalid`);
    await loadAll();
  };

  const reinstateCertificate = async (certificate: AdminCertificate) => {
    const confirmed = await confirmDialog({
      title: "Reinstate certificate?",
      description: `Reinstate ${certificate.id}? Public verification will show it as valid again.`,
      confirmLabel: "Reinstate",
      tone: "default",
    });
    if (!confirmed) return;
    setActionError("");

    const res = await fetch("/api/certificates/reinstate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ id: certificate.id }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      const message = Array.isArray(data?.message) ? data.message.join(" · ") : data?.message;
      setActionError(message ? friendlyCertificateError(message) : "Failed to reinstate certificate");
      return;
    }

    setNotice(`${certificate.id} reinstated — public verification is valid again`);
    await loadAll();
  };

  const deleteCertificate = async (certificate: AdminCertificate) => {
    const confirmed = await confirmDialog({
      title: "Delete certificate?",
      description: `Delete ${certificate.id}? It will stop verifying immediately. The record is kept and can be restored from the Deleted filter.`,
      confirmLabel: "Delete certificate",
      tone: "danger",
    });
    if (!confirmed) return;
    setActionError("");

    const res = await fetch(`/api/certificates?id=${encodeURIComponent(certificate.id)}`, {
      method: "DELETE",
      credentials: "include",
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      const message = Array.isArray(data?.message) ? data.message.join(" · ") : data?.message;
      setActionError(message ? friendlyCertificateError(message) : "Failed to delete certificate");
      return;
    }

    setNotice(`${certificate.id} deleted — restore it from the Deleted filter if needed`);
    await loadAll();
  };

  const restoreCertificate = async (certificate: AdminCertificate) => {
    setActionError("");

    const res = await fetch("/api/certificates/restore", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ id: certificate.id }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      const message = Array.isArray(data?.message) ? data.message.join(" · ") : data?.message;
      setActionError(message ? friendlyCertificateError(message) : "Failed to restore certificate");
      return;
    }

    setNotice(`${certificate.id} restored — it verifies again as ${data.status ?? "issued"}`);
    await loadAll();
  };

  /* Upload the generated PDF into the private bucket. The file input is hidden
     and triggered programmatically so each row needs only one button. */
  const uploadCertificatePdf = (certificate: AdminCertificate) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/pdf,.pdf";
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;

      if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
        setActionError("Only PDF files can be attached to a certificate.");
        return;
      }

      setActionError("");
      const form = new FormData();
      form.append("file", file);

      const res = await fetch(`/api/certificates/${encodeURIComponent(certificate.id)}/pdf`, {
        method: "POST",
        body: form,
        credentials: "include",
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        const message = Array.isArray(data?.message) ? data.message.join(" · ") : data?.message;
        setActionError(message || "Failed to upload the certificate PDF");
        return;
      }

      setNotice(
        `PDF attached to ${certificate.id} (${formatFileSize(data?.pdfSize ?? file.size)})`,
      );
      await loadAll();
    };
    input.click();
  };

  const deleteCertificatePdf = async (certificate: AdminCertificate) => {
    const confirmed = await confirmDialog({
      title: "Remove certificate PDF?",
      description: `Remove the PDF attached to ${certificate.id}? The record stays and still verifies, but the document can no longer be downloaded.`,
      confirmLabel: "Remove PDF",
      tone: "danger",
    });
    if (!confirmed) return;
    setActionError("");

    const res = await fetch(`/api/certificates/${encodeURIComponent(certificate.id)}/pdf`, {
      method: "DELETE",
      credentials: "include",
    });

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setActionError(data?.message || "Failed to remove the PDF");
      return;
    }

    setNotice(`PDF removed from ${certificate.id}`);
    await loadAll();
  };

  const persistSurveyContent = async (next: SurveyContent, message: string) => {
    if (savingSurvey) return false;

    setSavingSurvey(true);
    setSurveyError("");
    setActionError("");

    const payload = withSurveyVerticalCount(next);
    const res = await fetch("/api/survey/content", {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);

    if (!res.ok) {
      const message = apiErrorMessage(data, "Failed to publish survey services");
      setSurveyError(message);
      setActionError(message);
      setSavingSurvey(false);
      return false;
    }

    setSurveyContent(isSurveyContent(data?.content) ? data.content : payload);
    setSurveyPublished(true);
    setNotice(message);
    setSavingSurvey(false);
    return true;
  };

  const saveSurveyNetwork = async () => {
    const requirements = networkDraft.requirements
      .map((requirement) => requirement.trim())
      .filter(Boolean);

    if (
      !networkDraft.eyebrow.trim() ||
      !networkDraft.title.trim() ||
      !networkDraft.description.trim() ||
      !networkDraft.objective.trim() ||
      requirements.length === 0
    ) {
      setActionError(
        "Add the field team network eyebrow, title, description, at least one requirement and the objective.",
      );
      return;
    }

    const network = { ...networkDraft, requirements };
    const ok = await persistSurveyContent(
      { ...surveyContent, network },
      "Field team network saved",
    );
    if (ok) setNetworkDraft(network);
  };

  const saveSurveyVertical = async () => {
    if (!surveyDraft) return;

    const draft = surveyDraft;
    if (!draft.tag.trim() || !draft.title.trim() || !draft.summary.trim()) {
      setSurveyError("Side heading, title and description are required.");
      return;
    }

    const existing =
      draft.index === null ? undefined : surveyContent.verticals[draft.index];
    const vertical = fromSurveyVerticalDraft(draft, existing);

    if (vertical.services.length === 0) {
      setSurveyError("Add at least one service point, one per line.");
      return;
    }

    const verticals =
      draft.index === null
        ? [...surveyContent.verticals, vertical]
        : surveyContent.verticals.map((item, index) =>
            index === draft.index ? vertical : item,
          );

    const ok = await persistSurveyContent(
      { ...surveyContent, verticals },
      draft.index === null ? "Survey service added" : "Survey service updated",
    );
    if (ok) setSurveyDraft(null);
  };

  const deleteSurveyVertical = async (index: number) => {
    const vertical = surveyContent.verticals[index];
    if (!vertical) return;
    const confirmed = await confirmDialog({
      title: "Remove survey service?",
      description: `Remove "${vertical.title}" from the survey page?`,
      confirmLabel: "Remove service",
      tone: "danger",
    });
    if (!confirmed) return;

    await persistSurveyContent(
      {
        ...surveyContent,
        verticals: surveyContent.verticals.filter((_, itemIndex) => itemIndex !== index),
      },
      "Survey service removed",
    );
  };

  const moveSurveyVertical = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= surveyContent.verticals.length) return;

    const verticals = [...surveyContent.verticals];
    [verticals[index], verticals[target]] = [verticals[target], verticals[index]];

    await persistSurveyContent(
      { ...surveyContent, verticals },
      "Survey service order saved",
    );
  };

  const toggleSurveyVerticalVisibility = async (index: number) => {
    const vertical = surveyContent.verticals[index];
    if (!vertical) return;

    const verticals = surveyContent.verticals.map((item, itemIndex) =>
      itemIndex === index ? { ...item, hidden: !item.hidden } : item,
    );

    await persistSurveyContent(
      { ...surveyContent, verticals },
      vertical.hidden ? "Survey service shown" : "Survey service hidden",
    );
  };

  const saveSurveyor = async () => {
    if (!surveyorDraft || savingSurveyor) return;
    setSavingSurveyor(true);
    setSurveyorError("");

    if (!surveyorDraft.name.trim() || !surveyorDraft.email.trim() || !surveyorDraft.phone.trim()) {
      setSurveyorError("Name, email and phone are required.");
      setSavingSurveyor(false);
      return;
    }

    const body = {
      name: surveyorDraft.name,
      email: surveyorDraft.email,
      phone: surveyorDraft.phone,
      role: surveyorDraft.role,
      location: surveyorDraft.location,
      coverage: splitCoverageList(surveyorDraft.coverage),
      availability: surveyorDraft.availability,
      capacity: surveyorDraft.capacity,
      languages: splitCommaList(surveyorDraft.languages),
      skills: splitCommaList(surveyorDraft.skills),
      experience: surveyorDraft.experience,
      notes: surveyorDraft.notes,
      status: surveyorDraft.status,
    };

    const res = surveyorDraft.id
      ? await fetch(`/api/surveyors/${surveyorDraft.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(body),
        })
      : await fetch("/api/surveyors/register", {
          /* Admins adding someone manually go through the public endpoint, so a
             new profile starts in the same "applied" state as a self-signup. */
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(body),
        });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      const message = Array.isArray(data?.message) ? data.message.join(" · ") : data?.message;
      setSurveyorError(message || "Failed to save surveyor");
      setSavingSurveyor(false);
      return;
    }

    // Registration ignores status, so promote it separately when adding.
    if (!surveyorDraft.id && surveyorDraft.status !== "applied" && data?.surveyor?.id) {
      const statusRes = await fetch(`/api/surveyors/${data.surveyor.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: surveyorDraft.status }),
      });
      if (!statusRes.ok) {
        const statusData = await statusRes.json().catch(() => null);
        const statusMessage = Array.isArray(statusData?.message)
          ? statusData.message.join(" · ")
          : statusData?.message;
        setSurveyorError(
          statusMessage || "Surveyor was added, but the status could not be updated",
        );
        setSavingSurveyor(false);
        await loadAll();
        return;
      }
    }

    setNotice(surveyorDraft.id ? "Surveyor profile updated" : "Surveyor added to the network");
    setSurveyorDraft(null);
    setSavingSurveyor(false);
    await loadAll();
  };

  const openSurveyorAudit = async (surveyor: Surveyor) => {
    setAuditSurveyor(surveyor);
    setAuditEntries([]);
    setAuditLoading(true);

    try {
      const res = await fetch(`/api/surveyors/${surveyor.id}/audit`, withCookies());
      const data = await res.json().catch(() => null);
      if (res.ok) setAuditEntries(data?.audit ?? []);
    } finally {
      setAuditLoading(false);
    }
  };

  const setSurveyorStatus = async (surveyor: Surveyor, status: SurveyorStatus) => {
    setActionError("");

    const res = await fetch(`/api/surveyors/${surveyor.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ status }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      const message = Array.isArray(data?.message) ? data.message.join(" · ") : data?.message;
      setActionError(message || "Failed to update status");
      return;
    }

    setNotice(`${surveyor.name} → ${SURVEYOR_STATUS_LABELS[status]}`);
    await loadAll();
  };

  const deleteSurveyor = async (surveyor: Surveyor) => {
    const confirmed = await confirmDialog({
      title: "Remove surveyor?",
      description: `Remove ${surveyor.name} from the surveyor network? This deletes the profile permanently.`,
      confirmLabel: "Remove surveyor",
      tone: "danger",
    });
    if (!confirmed) return;
    setActionError("");

    const res = await fetch(`/api/surveyors/${surveyor.id}`, {
      method: "DELETE",
      credentials: "include",
    });

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setActionError(data?.message || "Failed to remove surveyor");
      return;
    }

    setNotice(`${surveyor.name} removed from the network`);
    await loadAll();
  };

  const saveEnquiry = async () => {
    if (!enquiryDraft || savingEnquiry) return;
    setSavingEnquiry(true);
    setEnquiryError("");

    try {
      const res = await fetch(`/api/survey/enquiries/${enquiryDraft.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          status: enquiryDraft.status,
          notes: enquiryDraft.notes,
        }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        const message = Array.isArray(data?.message) ? data.message.join(" · ") : data?.message;
        setEnquiryError(message || "Failed to update enquiry");
        return;
      }

      setNotice(`${enquiryDraft.name}'s enquiry updated`);
      setEnquiryDraft(null);
      await loadAll();
    } catch {
      setEnquiryError("Could not reach the server. Try again.");
    } finally {
      setSavingEnquiry(false);
    }
  };

  const deleteEnquiry = async (enquiry: SurveyEnquiry) => {
    const confirmed = await confirmDialog({
      title: "Delete enquiry?",
      description: `Delete the enquiry from ${enquiry.name}? This cannot be undone.`,
      confirmLabel: "Delete enquiry",
      tone: "danger",
    });
    if (!confirmed) return;
    setActionError("");

    const res = await fetch(`/api/survey/enquiries/${enquiry.id}`, {
      method: "DELETE",
      credentials: "include",
    });

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setActionError(data?.message || "Failed to delete enquiry");
      return;
    }

    setNotice("Enquiry deleted");
    await loadAll();
  };

  const uploadImage = async (file: File): Promise<boolean> => {
    if (!draft || uploading) return false;

    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (file.type && !allowed.includes(file.type)) {
      setFormError("Choose a JPG, PNG, WebP or GIF image.");
      return false;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError("Photo must be 5MB or smaller.");
      return false;
    }

    setUploading(true);
    setFormError("");

    try {
      const form = new FormData();
      form.append("file", file);

      const res = await fetch("/api/upload", {
        method: "POST",
        body: form,
        credentials: "include",
      });
      const body = await res.json().catch(() => null);

      if (!res.ok || typeof body?.url !== "string") {
        const detail = Array.isArray(body?.message)
          ? body.message.join(" ")
          : body?.error || body?.message;
        setFormError(detail || "Could not upload this photo. Try another image.");
        return false;
      }

      setDraft((current) => (current ? { ...current, imageUrl: body.url } : current));
      return true;
    } catch {
      setFormError("Could not reach the server. The photo was not uploaded.");
      return false;
    } finally {
      setUploading(false);
    }
  };

  const saveRole = async () => {
    if (!roleDraft || savingRole) return;
    const trimmed = roleDraft.name.trim();
    if (!trimmed) {
      setRoleFormError("Job title is required");
      return;
    }

    setSavingRole(true);
    setRoleFormError("");
    setActionError("");

    const isEdit = Boolean(roleDraft.id);
    const res = await fetch(isEdit ? `/api/roles/${roleDraft.id}` : "/api/roles", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ name: trimmed }),
    });
    const data = await res.json().catch(() => null);

    if (!res.ok) {
      setRoleFormError(data?.error || (isEdit ? "Failed to rename job title" : "Failed to add job title"));
      setSavingRole(false);
      return;
    }

    setNotice(isEdit ? "Job title updated successfully" : "New job title created successfully");
    setRoleDraft(null);
    setSavingRole(false);
    await loadAll();
  };

  const deleteRole = async (role: OrgRole) => {
    const confirmed = await confirmDialog({
      title: "Delete job title?",
      description: `Delete job title "${role.name}"? Members with this title will be set to unassigned.`,
      confirmLabel: "Delete job title",
      tone: "danger",
    });
    if (!confirmed) return;
    setActionError("");

    const res = await fetch(`/api/roles/${role.id}`, { method: "DELETE", credentials: "include" });
    const data = await res.json().catch(() => null);

    if (!res.ok) {
      setActionError(data?.error || "Failed to delete job title");
      return;
    }

    setNotice("Job title deleted");
    await loadAll();
  };

  const saveOrgTeam = async () => {
    if (!teamDraft || savingTeam) return;
    const trimmed = teamDraft.name.trim();
    if (!trimmed) {
      setTeamFormError("Team name is required");
      return;
    }

    setSavingTeam(true);
    setTeamFormError("");
    setActionError("");

    const isEdit = Boolean(teamDraft.id);
    const res = await fetch(isEdit ? `/api/teams/${teamDraft.id}` : "/api/teams", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ name: trimmed }),
    });
    const data = await res.json().catch(() => null);

    if (!res.ok) {
      setTeamFormError(data?.error || (isEdit ? "Failed to rename team" : "Failed to add team"));
      setSavingTeam(false);
      return;
    }

    setNotice(isEdit ? "Team updated successfully" : "Team created successfully");
    setTeamDraft(null);
    setSavingTeam(false);
    await loadAll();
  };

  const deleteOrgTeam = async (team: OrgTeam) => {
    const confirmed = await confirmDialog({
      title: "Delete team?",
      description: `Delete team "${team.name}"? Members will be set to no team.`,
      confirmLabel: "Delete team",
      tone: "danger",
    });
    if (!confirmed) return;
    setActionError("");

    const res = await fetch(`/api/teams/${team.id}`, { method: "DELETE", credentials: "include" });
    const data = await res.json().catch(() => null);

    if (!res.ok) {
      setActionError(data?.error || "Failed to delete team");
      return;
    }

    setNotice("Team deleted");
    await loadAll();
  };

  const saveSettings = async () => {
    setActionError("");
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        tagline,
        description,
        contactEmail,
        financialEmail,
        supportEmail,
        surveyOpportunities,
      }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      setActionError(data?.error || "Failed to save settings");
      return;
    }

    setNotice("Settings saved successfully");
  };

  /* Page switches save immediately rather than on the card's Save button: they
     are the difference between a 404 and a live page, so a half-filled settings
     form must not be able to publish one by accident. */
  const togglePage = async (page: keyof PageVisibility, next: boolean) => {
    if (savingPages) return;

    setActionError("");
    setSavingPages(true);

    try {
      const res = await fetch("/api/pages", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ [page]: next }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        setActionError(data?.error || "Failed to update page visibility");
        return;
      }

      const nextPageVisibility = normalizePageVisibility(data?.pages);
      setPageVisibility(nextPageVisibility);
      updatePageVisibilityCache(nextPageVisibility);

      const label = PAGE_SWITCHES.find((item) => item.key === page)?.label ?? "Page";
      setNotice(next ? `${label} page published` : `${label} page unpublished`);
    } catch {
      setActionError("Could not reach the server. Try again.");
    } finally {
      setSavingPages(false);
    }
  };

  if (authLoading || isAdmin === null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
          <p className="text-sm font-medium text-muted-foreground">Loading workspace…</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-foreground">
        <Card className="w-full max-w-md border-border bg-card shadow-xl">
          <CardHeader className="text-center">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center overflow-hidden rounded-full shadow-md ring-1 ring-border">
              <Image src="/brand/departments/admin.webp" alt="Kavi Solutions Admin" width={512} height={512} className="h-full w-full object-cover" />
            </div>
            <CardTitle className="text-2xl font-bold">Admin Portal</CardTitle>
            <CardDescription>Sign in with an authorised administrator account to access this workspace.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Link
              href="/login?next=/admin"
              className={`${buttonVariants({ variant: "default", size: "lg" })} w-full font-semibold shadow-sm`}
            >
              Sign In to Continue
            </Link>
            <div className="text-center">
              <Link href="/team" className="text-xs text-muted-foreground transition-colors hover:text-foreground">
                ← Return to public team page
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12 text-foreground">
        <Card className="w-full max-w-md border-border bg-card text-center shadow-xl">
          <CardHeader>
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
              <Shield className="h-6 w-6" />
            </div>
            <CardTitle className="text-xl font-bold">Access Denied</CardTitle>
            <CardDescription>
              <strong className="text-foreground">{session.user.email}</strong> is not listed as an administrator for Kavi Solutions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button variant="outline" className="w-full" onClick={() => authClient.signOut()}>
              <LogOut className="h-4 w-4" /> Sign out
            </Button>
            <Link href="/team" className="inline-block text-xs text-muted-foreground hover:text-foreground">
              ← Return to public team page
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const activeSection =
    (section ? sections.find((item) => item.key === section) : null) ?? sections[0];
  const sectionDataReady = section
    ? SECTION_LOAD_SCOPES[section].every((scope) => loadedScopes.includes(scope))
    : false;
  const sectionCount = (key: SectionKey): number | null => {
    if (!SECTION_LOAD_SCOPES[key].every((scope) => loadedScopes.includes(scope))) {
      return null;
    }
    switch (key) {
      case "team":
        return members.length;
      case "roles":
        return roles.length;
      case "teams":
        return orgTeams.length;
      case "projects":
        return projects.length;
      case "certificates":
        return certificates.length;
      case "survey":
        return surveyContent.verticals.length;
      case "surveyors":
        return surveyors.length;
      case "enquiries":
        return enquiries.length;
      case "admins":
        return admins.length;
      default:
        return null;
    }
  };

  return (
    <AdminShell
      title={activeSection.label}
      subtitle={activeSection.description}
      headerIcon={activeSection.icon}
      breadcrumb={`Workspace > ${activeSection.label}`}
      groups={[
        {
          label: "Workspace",
          items: [
            { key: "access", label: "Access roles", icon: KeyRound, href: "/admin/access", permission: "access.roles.manage" },
            (() => {
              const item = sectionByKey("admins");
              return { key: "admins", label: item.label, icon: item.icon, count: sectionCount("admins"), permission: item.permission };
            })(),
            { key: "users", label: "Users", icon: UserCog, href: "/admin/users", permission: "access.users.manage" },
            ...WORKSPACE_SECTIONS.filter((key) => key !== "admins" && key !== "settings").map((key) => {
              const item = sectionByKey(key);
              return { key, label: item.label, icon: item.icon, count: sectionCount(key), permission: item.permission };
            }),
            { key: "social", label: "Social agent", icon: Sparkles, permission: "workspace.social" },
            { key: "social-planner", label: "Social planner", icon: CalendarDays, href: "/admin/social-planner", permission: "workspace.social" },
            (() => {
              const item = sectionByKey("settings");
              return { key: "settings", label: item.label, icon: item.icon, count: sectionCount("settings"), permission: item.permission };
            })(),
          ],
        },
        {
          label: "Services",
          items: ADMIN_SERVICES_GROUP.items,
        },
      ]}
      activeKey={section ?? undefined}
      requiredPermission={section ? sectionByKey(section).permission : undefined}
      onNavigate={selectSection}
      liveHref="/team"
      actions={
        <div className="flex items-center gap-2.5">
          {section === "team" && (
            <>
              <button
                type="button"
                onClick={exportMembersCsv}
                className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-[#131B2E] hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2 transition-all shadow-xs dark:shadow-sm"
              >
                <Download className="h-4 w-4" />
                <span>Export</span>
                <span className="text-xs text-slate-400">⌄</span>
              </button>
              <Button
                onClick={() => {
                  setDraft(emptyDraft(members[0]?.gradient ?? "from-violet-500 to-purple-500"));
                  setFormError("");
                }}
                className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/25 transition-all"
              >
                <Plus className="h-4 w-4" /> Add Member
              </Button>
            </>
          )}

          {section === "projects" && (
            <>
              <button
                type="button"
                onClick={exportProjectsCsv}
                className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-[#131B2E] hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2 transition-all shadow-xs dark:shadow-sm"
              >
                <Download className="h-4 w-4" />
                <span>Export</span>
                <span className="text-xs text-slate-400">⌄</span>
              </button>
              <Button
                onClick={() => {
                  setProjectDraft(emptyProjectDraft());
                  setProjectFormError("");
                  setNewSkill("");
                }}
                className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/25 transition-all"
              >
                <Plus className="h-4 w-4" /> Add Project
              </Button>
            </>
          )}

          {section === "certificates" && (
            <>
              <button
                type="button"
                onClick={downloadCertificatesCsv}
                className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-[#131B2E] hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2 transition-all shadow-xs dark:shadow-sm"
              >
                <Download className="h-4 w-4" />
                <span>Export</span>
                <span className="text-xs text-slate-400">⌄</span>
              </button>
              <Button
                onClick={() => {
                  setCertificateDraft(emptyCertificateDraft());
                  setCertificateError("");
                }}
                className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/25 transition-all"
              >
                <Plus className="h-4 w-4" /> Issue Certificate
              </Button>
            </>
          )}

          {section === "roles" && (
            <>
              <button
                type="button"
                onClick={exportRolesCsv}
                className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-[#131B2E] hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2 transition-all shadow-xs dark:shadow-sm"
              >
                <Download className="h-4 w-4" />
                <span>Export</span>
                <span className="text-xs text-slate-400">⌄</span>
              </button>
              <Button
                onClick={() => {
                  setRoleDraft({ name: "" });
                  setRoleFormError("");
                }}
                className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/25 transition-all"
              >
                <Plus className="h-4 w-4" /> Add Job Title
              </Button>
            </>
          )}

          {section === "teams" && (
            <>
              <button
                type="button"
                onClick={exportTeamsCsv}
                className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-[#131B2E] hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2 transition-all shadow-xs dark:shadow-sm"
              >
                <Download className="h-4 w-4" />
                <span>Export</span>
                <span className="text-xs text-slate-400">⌄</span>
              </button>
              <Button
                onClick={() => {
                  setTeamDraft({ name: "" });
                  setTeamFormError("");
                }}
                className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/25 transition-all"
              >
                <Plus className="h-4 w-4" /> Add Team
              </Button>
            </>
          )}

          {section === "settings" && (
            <>
              <button
                type="button"
                onClick={exportSettingsJson}
                className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-[#131B2E] hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-medium text-slate-700 dark:text-slate-200 flex items-center gap-2 transition-all shadow-xs dark:shadow-sm"
              >
                <Download className="h-4 w-4" />
                <span>Export</span>
                <span className="text-xs text-slate-400">⌄</span>
              </button>
              <Button
                onClick={saveSettings}
                className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/25 transition-all"
              >
                <Save className="h-4 w-4" /> Save Changes
              </Button>
            </>
          )}

          <Link
            href="/team"
            target="_blank"
            className="hidden sm:flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700/60 bg-white dark:bg-[#131B2E] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Live team page"
          >
            <ExternalLink className="h-4 w-4" />
          </Link>
        </div>
      }
      kpiStrip={
        !sectionDataReady ? null : section === "team" ? (
          <AdminKpiRow items={teamKpiItems} />
        ) : section === "roles" ? (
          <AdminKpiRow items={rolesKpiItems} />
        ) : section === "teams" ? (
          <AdminKpiRow items={teamsKpiItems} />
        ) : section === "projects" ? (
          <AdminKpiRow items={projectsKpiItems} />
        ) : section === "certificates" ? (
          <AdminKpiRow items={certKpiItems} />
        ) : section === "admins" ? (
          <AdminKpiRow items={adminsKpiItems} />
        ) : section === "settings" ? (
          <AdminKpiRow items={settingsKpiItems} />
        ) : null
      }
    >

          {/* Feedback Notices */}
          {notice && (
            <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{notice}</span>
            </div>
          )}

          {actionError && (
            <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          {!sectionDataReady ? (
            <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white text-slate-500 dark:border-slate-800 dark:bg-[#111726]/90 dark:text-slate-400">
              <Loader2 className="h-6 w-6 animate-spin text-indigo-600 dark:text-indigo-400" />
              <p className="text-sm font-medium">
                Loading {activeSection.label.toLowerCase()}…
              </p>
            </div>
          ) : (
            <>
          {/* SECTION: TEAM MEMBERS */}
          {section === "team" && (
            <TeamSection
              roles={roles}
              orgTeams={orgTeams}
              draft={draft}
              setDraft={setDraft}
              savingMember={savingMember}
              formError={formError}
              uploading={uploading}
              uploadImage={uploadImage}
              saveMember={saveMember}
              deleteMember={deleteMember}
              memberQuery={memberQuery}
              setMemberQuery={setMemberQuery}
              roleFilter={roleFilter}
              setRoleFilter={setRoleFilter}
              teamFilter={teamFilter}
              setTeamFilter={setTeamFilter}
              memberPage={memberPage}
              setMemberPage={setMemberPage}
              memberPageSize={memberPageSize}
              setMemberPageSize={setMemberPageSize}
              filteredMembers={filteredMembers}
              paginatedMembers={paginatedMembers}
              totalMemberPages={totalMemberPages}
              setPreview={setPreview}
            />
          )}

          {/* SECTION: ROLES */}
          {section === "roles" && (
            <RolesSection
              roles={roles}
              members={members}
              roleDraft={roleDraft}
              setRoleDraft={setRoleDraft}
              savingRole={savingRole}
              roleFormError={roleFormError}
              setRoleFormError={setRoleFormError}
              saveRole={saveRole}
              deleteRole={deleteRole}
              roleQuery={roleQuery}
              setRoleQuery={setRoleQuery}
              roleUsageFilter={roleUsageFilter}
              setRoleUsageFilter={setRoleUsageFilter}
              rolePage={rolePage}
              setRolePage={setRolePage}
              rolePageSize={rolePageSize}
              setRolePageSize={setRolePageSize}
              filteredRoles={filteredRoles}
              paginatedRoles={paginatedRoles}
              totalRolePages={totalRolePages}
              setRoleFilter={setRoleFilter}
              selectSection={selectSection}
            />
          )}

          {/* SECTION: TEAMS */}
          {section === "teams" && (
            <TeamsSection
              orgTeams={orgTeams}
              members={members}
              teamDraft={teamDraft}
              setTeamDraft={setTeamDraft}
              savingTeam={savingTeam}
              teamFormError={teamFormError}
              setTeamFormError={setTeamFormError}
              saveOrgTeam={saveOrgTeam}
              deleteOrgTeam={deleteOrgTeam}
              teamQuery={teamQuery}
              setTeamQuery={setTeamQuery}
              teamUsageFilter={teamUsageFilter}
              setTeamUsageFilter={setTeamUsageFilter}
              orgTeamPage={orgTeamPage}
              setOrgTeamPage={setOrgTeamPage}
              orgTeamPageSize={orgTeamPageSize}
              setOrgTeamPageSize={setOrgTeamPageSize}
              filteredOrgTeams={filteredOrgTeams}
              paginatedOrgTeams={paginatedOrgTeams}
              totalOrgTeamPages={totalOrgTeamPages}
              setTeamFilter={setTeamFilter}
              selectSection={selectSection}
            />
          )}

          {/* SECTION: PROJECTS */}
          {section === "projects" && (
            <ProjectsSection
              projects={projects}
              projectDraft={projectDraft}
              setProjectDraft={setProjectDraft}
              savingProject={savingProject}
              projectFormError={projectFormError}
              saveProject={saveProject}
              deleteProject={deleteProject}
              projectQuery={projectQuery}
              setProjectQuery={setProjectQuery}
              projectTypeFilter={projectTypeFilter}
              setProjectTypeFilter={setProjectTypeFilter}
              projectPage={projectPage}
              setProjectPage={setProjectPage}
              projectPageSize={projectPageSize}
              setProjectPageSize={setProjectPageSize}
              filteredProjects={filteredProjects}
              paginatedProjects={paginatedProjects}
              totalProjectPages={totalProjectPages}
              newSkill={newSkill}
              setNewSkill={setNewSkill}
              onOpenAdd={() => {
                setProjectDraft(emptyProjectDraft());
                setProjectFormError("");
                setNewSkill("");
              }}
            />
          )}

          {/* SECTION: CERTIFICATES */}
          {section === "certificates" && (
            <CertificatesSection
              certificates={certificates}
              certificateDraft={certificateDraft}
              setCertificateDraft={setCertificateDraft}
              savingCertificate={savingCertificate}
              certificateError={certificateError}
              setCertificateError={setCertificateError}
              saveCertificate={saveCertificate}
              certificateQuery={certificateQuery}
              setCertificateQuery={setCertificateQuery}
              certificateStatusFilter={certificateStatusFilter}
              setCertificateStatusFilter={setCertificateStatusFilter}
              certPage={certPage}
              setCertPage={setCertPage}
              certPageSize={certPageSize}
              setCertPageSize={setCertPageSize}
              filteredCertificates={filteredCertificates}
              paginatedCertificates={paginatedCertificates}
              totalCertPages={totalCertPages}
              deletedCertificateCount={deletedCertificateCount}
              revokedCertificateCount={revokedCertificateCount}
              certificateDraftIsRevoked={certificateDraftIsRevoked}
              certificateDraftIsDeleted={certificateDraftIsDeleted}
              revokeTarget={revokeTarget}
              setRevokeTarget={setRevokeTarget}
              revokeReason={revokeReason}
              setRevokeReason={setRevokeReason}
              confirmRevoke={confirmRevoke}
              reinstateCertificate={reinstateCertificate}
              deleteCertificate={deleteCertificate}
              restoreCertificate={restoreCertificate}
              uploadCertificatePdf={uploadCertificatePdf}
              deleteCertificatePdf={deleteCertificatePdf}
            />
          )}

          {/* SECTION: ADMINISTRATORS */}
          {/* SECTION: SOCIAL AGENT */}
          {section === "social" && <SocialPanel />}

          {section === "admins" && (
            <AdminsSection
              admins={admins}
              onReload={() => loadAll(SECTION_LOAD_SCOPES.admins)}
              notify={setNotice}
              fail={setActionError}
            />
          )}

          {/* SECTION: SETTINGS */}
          {section === "settings" && (
            <SettingsSection
              tagline={tagline}
              setTagline={setTagline}
              description={description}
              setDescription={setDescription}
              supportEmail={supportEmail}
              setSupportEmail={setSupportEmail}
              surveyOpportunities={surveyOpportunities}
              setSurveyOpportunities={setSurveyOpportunities}
              saveSettings={saveSettings}
              pageVisibility={pageVisibility}
              savingPages={savingPages}
              togglePage={togglePage}
              settingsPageQuery={settingsPageQuery}
              setSettingsPageQuery={setSettingsPageQuery}
              settingsPageStatusFilter={settingsPageStatusFilter}
              setSettingsPageStatusFilter={setSettingsPageStatusFilter}
              filteredPageSwitches={filteredPageSwitches}
            />
          )}

            </>
          )}

          {/* Photo Lightbox Preview */}
          {preview && (
            <div
              className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
              onClick={() => setPreview(null)}
            >
              <div
                className="relative flex max-h-[85vh] max-w-xl flex-col items-center gap-4"
                onClick={(e) => e.stopPropagation()}
              >
                <img
                  src={preview}
                  alt="Full preview"
                  className="max-h-[75vh] w-auto rounded-2xl border border-white/20 object-contain shadow-2xl"
                />
                <Button variant="secondary" onClick={() => setPreview(null)}>
                  Close Preview
                </Button>
              </div>
            </div>
          )}
    </AdminShell>
  );
}
