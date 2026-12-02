/* eslint-disable @next/next/no-img-element */
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { authClient, useAuth } from "@/lib/auth-context";
import GradientPicker from "@/components/GradientPicker";
import SocialPanel from "@/components/admin/SocialPanel";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { apiErrorMessage } from "@/lib/api-error";
import {
  normalizePageVisibility,
  PUBLIC_PAGES,
  type PageVisibility,
} from "@/lib/public-pages";
import { updatePageVisibilityCache } from "@/lib/use-page-visibility";
import { getInitials, type OrgRole, type OrgTeam, type TeamMember, type Project, COMMON_SKILLS } from "@/lib/team";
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

type AdminEntry = { email: string; source: "env" | "db" };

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
  { key: "team", label: "Team members", icon: Users, description: "Manage your public team directory and member profiles" },
  { key: "roles", label: "Roles", icon: BriefcaseBusiness, description: "Define titles and job responsibilities" },
  { key: "teams", label: "Teams", icon: Layers3, description: "Organize people into functional teams and departments" },
  { key: "projects", label: "Projects", icon: FolderKanban, description: "Manage featured work, tech stacks, and live links" },
  { key: "certificates", label: "Certificates", icon: Award, description: "Issue, revoke and reinstate verifiable certificates" },
  { key: "survey", label: "Survey services", icon: BarChart3, description: "Manage the service cards shown on the survey and research page" },
  { key: "surveyors", label: "Surveyors", icon: ClipboardList, description: "Review and verify the field surveyor network" },
  { key: "enquiries", label: "Survey enquiries", icon: Inbox, description: "Client project enquiries from the survey page" },
  { key: "social", label: "Social agent", icon: Sparkles, description: "Plan a year of images, generate captions and publish on schedule" },
  { key: "admins", label: "Administrators", icon: ShieldCheck, description: "Control workspace access and administrative privileges" },
  { key: "settings", label: "Settings", icon: Settings2, description: "Update company profile and public page metadata" },
] as const;

type SectionKey = (typeof sections)[number]["key"];

const WORKSPACE_SECTIONS: SectionKey[] = [
  "team",
  "roles",
  "teams",
  "projects",
  "certificates",
  "admins",
  "settings",
];

const SURVEY_SECTIONS: SectionKey[] = ["survey", "surveyors", "enquiries"];

/* Internal leads are stored as one `Name | short note` per line in Settings.
   Mirror the API parser so the admin list reflects saved edits immediately. */
const parseSurveyLeads = (value: string): { name: string; note: string }[] =>
  value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [name, ...rest] = line.split("|");
      return { name: name.trim().slice(0, 120), note: rest.join("|").trim().slice(0, 160) };
    })
    .filter((item) => item.name)
    .slice(0, 30);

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

  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [section, setSection] = useState<SectionKey>("team");
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "dark";
    const stored =
      window.localStorage.getItem("kavi-theme") ||
      window.localStorage.getItem("kavi-admin-theme");
    return stored === "light" ? "light" : "dark";
  });

  const [members, setMembers] = useState<TeamMember[]>([]);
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

  const [adminQuery, setAdminQuery] = useState("");
  const [adminSourceFilter, setAdminSourceFilter] = useState<"all" | "env" | "db">("all");
  const [adminPage, setAdminPage] = useState(1);
  const [adminPageSize, setAdminPageSize] = useState(10);
  const [adminDraft, setAdminDraft] = useState<{ email: string } | null>(null);
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [adminFormError, setAdminFormError] = useState("");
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

  const filteredAdmins = useMemo(() => {
    const query = adminQuery.trim().toLowerCase();
    return admins.filter((a) => {
      const matchesQuery = !query || a.email.toLowerCase().includes(query);
      const matchesSource = adminSourceFilter === "all" || a.source === adminSourceFilter;
      return matchesQuery && matchesSource;
    });
  }, [admins, adminQuery, adminSourceFilter]);

  useEffect(() => {
    setAdminPage(1);
  }, [adminQuery, adminSourceFilter]);

  const totalAdminPages = Math.max(1, Math.ceil(filteredAdmins.length / adminPageSize));
  const paginatedAdmins = useMemo(() => {
    const start = (adminPage - 1) * adminPageSize;
    return filteredAdmins.slice(start, start + adminPageSize);
  }, [filteredAdmins, adminPage, adminPageSize]);

  const exportAdminsCsv = () => {
    const headers = ["Email", "Source", "Status"];
    const rows = filteredAdmins.map((a) => [
      a.email,
      a.source === "env" ? "System (Environment)" : "Database",
      "Active",
    ]);
    const csvContent = [
      headers.join(","),
      ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `kavi-admins-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
  };

  // Team KPI Items
  const teamKpiItems: AdminKpiItem[] = useMemo(() => {
    const total = members.length;
    const assigned = members.filter((m) => Boolean(m.role || m.teamId)).length;
    const unassigned = Math.max(0, total - assigned);
    const teamsCount = orgTeams.length;

    return [
      { label: "Total Members", value: total, icon: Users, color: "purple" },
      { label: "Assigned", value: assigned, icon: CheckCircle2, color: "emerald" },
      { label: "Unassigned", value: unassigned, icon: UserRound, color: "amber" },
      { label: "Teams", value: teamsCount, icon: Layers, color: "cyan" },
    ];
  }, [members, orgTeams]);

  // Roles KPI Items
  const rolesKpiItems: AdminKpiItem[] = useMemo(() => {
    const total = roles.length;
    const assigned = roles.filter((r) => members.some((m) => m.role === r.name)).length;
    const unassigned = Math.max(0, total - assigned);
    const activeHolders = members.filter((m) => Boolean(m.role)).length;

    return [
      { label: "Total Roles", value: total, icon: Shield, color: "purple" },
      { label: "Assigned Roles", value: assigned, icon: CheckCircle2, color: "emerald" },
      { label: "Unassigned Roles", value: unassigned, icon: UserRound, color: "amber" },
      { label: "Role Holders", value: activeHolders, icon: Users, color: "cyan" },
    ];
  }, [roles, members]);

  // Teams KPI Items
  const teamsKpiItems: AdminKpiItem[] = useMemo(() => {
    const total = orgTeams.length;
    const assigned = members.filter((m) => Boolean(m.teamId)).length;
    const unassigned = Math.max(0, members.length - assigned);
    const avgSize = total > 0 ? (assigned / total).toFixed(1) : "0";

    return [
      { label: "Total Teams", value: total, icon: Layers3, color: "purple" },
      { label: "Assigned Members", value: assigned, icon: CheckCircle2, color: "emerald" },
      { label: "Unassigned", value: unassigned, icon: UserRound, color: "amber" },
      { label: "Avg Pod Size", value: avgSize, icon: Users, color: "cyan" },
    ];
  }, [orgTeams, members]);

  // Projects KPI Items
  const projectsKpiItems: AdminKpiItem[] = useMemo(() => {
    const total = projects.length;
    const liveCount = projects.filter((p) => p.appLink || p.webLink).length;
    const techSkills = new Set(projects.flatMap((p) => p.skills || [])).size;
    const appTypes = projects.filter((p) => p.projectTypes?.includes("App")).length;

    return [
      { label: "Total Projects", value: total, icon: FolderKanban, color: "purple" },
      { label: "Live Deployments", value: liveCount, icon: CheckCircle2, color: "emerald" },
      { label: "Tech Stacks", value: techSkills, icon: Sparkles, color: "amber" },
      { label: "App Platforms", value: appTypes, icon: Layers, color: "cyan" },
    ];
  }, [projects]);

  // Certificates KPI Items
  const certKpiItems: AdminKpiItem[] = useMemo(() => {
    const total = certificates.length;
    const active = certificates.filter((c) => c.status === "issued").length;
    const revoked = certificates.filter((c) => c.status === "revoked").length;
    const withPdf = certificates.filter((c) => c.hasPdf).length;

    return [
      { label: "Total Issued", value: total, icon: Award, color: "purple" },
      { label: "Active Stamped", value: active, icon: CheckCircle2, color: "emerald" },
      { label: "Revoked", value: revoked, icon: Ban, color: "rose" },
      { label: "PDF Verified", value: withPdf, icon: FileText, color: "cyan" },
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
    const total = admins.length;
    const envAdmins = admins.filter((a) => a.source === "env").length;
    const dbAdmins = admins.filter((a) => a.source === "db").length;

    return [
      { label: "Total Admins", value: total, icon: ShieldCheck, color: "purple" },
      { label: "Env Allowlist", value: envAdmins, icon: CheckCircle2, color: "emerald" },
      { label: "Database Admins", value: dbAdmins, icon: Layers, color: "amber" },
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

  const loadAll = useCallback(async () => {
    const [teamRes, adminsRes, settingsRes, projectsRes, certificatesRes, surveyorsRes, enquiriesRes, pagesRes, surveyContentRes, locationsRes] = await Promise.all([
      fetch("/api/team", withCookies()),
      fetch("/api/admins", withCookies()),
      fetch("/api/settings", withCookies()),
      fetch("/api/projects", withCookies()),
      fetch("/api/certificates?includeDeleted=true", withCookies()),
      fetch("/api/surveyors", withCookies()),
      fetch("/api/survey/enquiries", withCookies()),
      fetch("/api/pages", withCookies()),
      fetch("/api/survey/content", withCookies()),
      fetch("/api/locations", withCookies()),
    ]);

    if ([teamRes, adminsRes].some((res) => res.status === 401 || res.status === 403)) {
      setIsAdmin(false);
      return;
    }

    const teamData = await teamRes.json();
    const adminsData = await adminsRes.json();
    const settingsData = await settingsRes.json().catch(() => null);
    const projectsData = await projectsRes.json().catch(() => null);
    const certificatesData = await certificatesRes.json().catch(() => null);
    const surveyorsData = await surveyorsRes.json().catch(() => null);
    const enquiriesData = await enquiriesRes.json().catch(() => null);
    const pagesData = await pagesRes.json().catch(() => null);
    const surveyContentData = await surveyContentRes.json().catch(() => null);
    const locationsData = await locationsRes.json().catch(() => null);

    setIsAdmin(true);
    setMembers(teamData.members ?? []);
    setRoles(teamData.roles ?? []);
    setOrgTeams(teamData.teams ?? []);
    setAdmins(adminsData.admins ?? []);
    setProjects(projectsData?.projects ?? []);
    setCertificates(certificatesData?.certificates ?? []);
    setSurveyors(surveyorsData?.surveyors ?? []);
    setSurveyLocations(Array.isArray(locationsData?.locations) ? locationsData.locations : []);
    setEnquiries(enquiriesData?.enquiries ?? []);
    setTagline(settingsData?.settings?.tagline ?? "");
    setDescription(settingsData?.settings?.description ?? "");
    setContactEmail(settingsData?.settings?.contactEmail ?? "");
    setFinancialEmail(settingsData?.settings?.financialEmail ?? "");
    setSupportEmail(settingsData?.settings?.supportEmail ?? "");
    setSurveyOpportunities(settingsData?.settings?.surveyOpportunities ?? "");
    const nextSurveyContent = isSurveyContent(surveyContentData?.content)
      ? surveyContentData.content
      : EMPTY_SURVEY_CONTENT;
    setSurveyPublished(isSurveyContent(surveyContentData?.content));
    setSurveyContent(nextSurveyContent);
    setNetworkDraft(nextSurveyContent.network);
    const nextPageVisibility = pagesData?.pages
      ? normalizePageVisibility(pagesData.pages)
      : null;
    setPageVisibility(nextPageVisibility);
    updatePageVisibilityCache(nextPageVisibility);
  }, []);

  const initialize = useCallback(
    async (hasSession: boolean) => {
      if (!hasSession) {
        setIsAdmin(false);
        return;
      }
      try {
        await loadAll();
      } catch {
        setIsAdmin(false);
      }
    },
    [loadAll],
  );

  useEffect(() => {
    if (authLoading) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async loader updates state after awaits
    void initialize(Boolean(session));
  }, [authLoading, session, initialize]);

  useEffect(() => {
    window.localStorage.setItem("kavi-admin-theme", theme);
    window.localStorage.setItem("kavi-theme", theme);
    document.documentElement.dataset.theme = theme;
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (!draft && !roleDraft && !teamDraft && !adminDraft && !projectDraft && !preview && !certificateDraft && !revokeTarget && !surveyorDraft && !surveyorView && !enquiryView && !surveyDraft) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [draft, roleDraft, teamDraft, adminDraft, projectDraft, preview, certificateDraft, revokeTarget, surveyorDraft, surveyorView, enquiryView, surveyDraft]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const s = params.get("section");
    // Old bookmarks point at the survey tabs that now live on /admin/survey.
    if (s && SURVEY_SECTIONS.includes(s as SectionKey)) {
      window.location.replace("/admin/survey");
      return;
    }
    if (s && sections.some((item) => item.key === s)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- sync initial tab from URL before paint
      setSection(s as SectionKey);
    }
  }, []);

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
    if (!window.confirm(`Delete project "${project.name}"?`)) return;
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
    if (!window.confirm(`Remove ${member.name} from the team directory?`)) return;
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
    if (
      !window.confirm(
        `Reinstate ${certificate.id}? Public verification will show it as valid again.`,
      )
    ) {
      return;
    }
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
    if (
      !window.confirm(
        `Delete ${certificate.id}? It will stop verifying immediately. The record is kept and can be restored from the Deleted filter.`,
      )
    ) {
      return;
    }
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
    if (
      !window.confirm(
        `Remove the PDF attached to ${certificate.id}? The record stays and still verifies, but the document can no longer be downloaded.`,
      )
    ) {
      return;
    }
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
    if (!window.confirm(`Remove "${vertical.title}" from the survey page?`)) return;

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
    if (
      !window.confirm(
        `Remove ${surveyor.name} from the surveyor network? This deletes the profile permanently.`,
      )
    ) {
      return;
    }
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
    if (!window.confirm(`Delete the enquiry from ${enquiry.name}? This cannot be undone.`)) {
      return;
    }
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

  const uploadImage = async (file: File) => {
    if (!draft || uploading) return;
    setUploading(true);
    setFormError("");

    const form = new FormData();
    form.append("file", file);

    const res = await fetch("/api/upload", {
      method: "POST",
      body: form,
      credentials: "include",
    });
    const body = await res.json().catch(() => null);

    if (!res.ok) {
      setFormError(body?.error || "Upload failed");
      setUploading(false);
      return;
    }

    setDraft((current) => (current ? { ...current, imageUrl: body.url } : current));
    setUploading(false);
  };

  const saveRole = async () => {
    if (!roleDraft || savingRole) return;
    const trimmed = roleDraft.name.trim();
    if (!trimmed) {
      setRoleFormError("Role title is required");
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
      setRoleFormError(data?.error || (isEdit ? "Failed to rename role" : "Failed to add role"));
      setSavingRole(false);
      return;
    }

    setNotice(isEdit ? "Role updated successfully" : "New role created successfully");
    setRoleDraft(null);
    setSavingRole(false);
    await loadAll();
  };

  const deleteRole = async (role: OrgRole) => {
    if (!window.confirm(`Delete role "${role.name}"? Members with this role will be set to unassigned.`)) return;
    setActionError("");

    const res = await fetch(`/api/roles/${role.id}`, { method: "DELETE", credentials: "include" });
    const data = await res.json().catch(() => null);

    if (!res.ok) {
      setActionError(data?.error || "Failed to delete role");
      return;
    }

    setNotice("Role deleted");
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
    if (!window.confirm(`Delete team "${team.name}"? Members will be set to no team.`)) return;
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

  const addAdmin = async () => {
    if (!adminDraft || savingAdmin) return;
    const trimmed = adminDraft.email.trim();
    if (!trimmed) {
      setAdminFormError("Administrator email is required");
      return;
    }

    setSavingAdmin(true);
    setAdminFormError("");
    setActionError("");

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
    setNotice("Administrator access granted");
    await loadAll();
  };

  const removeAdmin = async (email: string) => {
    if (!window.confirm(`Remove admin privileges for ${email}?`)) return;
    setActionError("");

    const res = await fetch(`/api/admins?email=${encodeURIComponent(email)}`, {
      method: "DELETE",
      credentials: "include",
    });

    const data = await res.json().catch(() => null);

    if (!res.ok) {
      setActionError(data?.error || "Failed to remove admin");
      return;
    }

    setNotice("Administrator removed");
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
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md">
              <span className="font-bold text-lg">K</span>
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

  const activeSection = sections.find((item) => item.key === section) ?? sections[0];
  const sectionCount = (key: SectionKey): number | null => {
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
          items: WORKSPACE_SECTIONS.map((key) => {
            const item = sectionByKey(key);
            return { key, label: item.label, icon: item.icon, count: sectionCount(key) };
          }),
        },
        {
          label: "Services",
          items: ADMIN_SERVICES_GROUP.items.map((item) =>
            /* Social agent is an inline section on this page, not a route. */
            item.key === "social" ? { ...item, href: undefined } : item,
          ),
        },
      ]}
      activeKey={section}
      onNavigate={selectSection}
      liveHref="/team"
      actions={
        <div className="flex items-center gap-2.5">
          {section === "team" && (
            <>
              <button
                type="button"
                onClick={exportMembersCsv}
                className="h-10 px-4 rounded-xl border border-slate-700/60 bg-[#131B2E] hover:bg-slate-800 text-sm font-medium text-slate-200 flex items-center gap-2 transition-all shadow-sm"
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
                className="h-10 px-4 rounded-xl border border-slate-700/60 bg-[#131B2E] hover:bg-slate-800 text-sm font-medium text-slate-200 flex items-center gap-2 transition-all shadow-sm"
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
                className="h-10 px-4 rounded-xl border border-slate-700/60 bg-[#131B2E] hover:bg-slate-800 text-sm font-medium text-slate-200 flex items-center gap-2 transition-all shadow-sm"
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
                className="h-10 px-4 rounded-xl border border-slate-700/60 bg-[#131B2E] hover:bg-slate-800 text-sm font-medium text-slate-200 flex items-center gap-2 transition-all shadow-sm"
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
                <Plus className="h-4 w-4" /> Add Role
              </Button>
            </>
          )}

          {section === "teams" && (
            <>
              <button
                type="button"
                onClick={exportTeamsCsv}
                className="h-10 px-4 rounded-xl border border-slate-700/60 bg-[#131B2E] hover:bg-slate-800 text-sm font-medium text-slate-200 flex items-center gap-2 transition-all shadow-sm"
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

          {section === "admins" && (
            <>
              <button
                type="button"
                onClick={exportAdminsCsv}
                className="h-10 px-4 rounded-xl border border-slate-700/60 bg-[#131B2E] hover:bg-slate-800 text-sm font-medium text-slate-200 flex items-center gap-2 transition-all shadow-sm"
              >
                <Download className="h-4 w-4" />
                <span>Export</span>
                <span className="text-xs text-slate-400">⌄</span>
              </button>
              <Button
                onClick={() => {
                  setAdminDraft({ email: "" });
                  setAdminFormError("");
                }}
                className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/25 transition-all"
              >
                <Plus className="h-4 w-4" /> Add Administrator
              </Button>
            </>
          )}

          {section === "settings" && (
            <>
              <button
                type="button"
                onClick={exportSettingsJson}
                className="h-10 px-4 rounded-xl border border-slate-700/60 bg-[#131B2E] hover:bg-slate-800 text-sm font-medium text-slate-200 flex items-center gap-2 transition-all shadow-sm"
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
            className="hidden sm:flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/60 bg-[#131B2E] text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Live team page"
          >
            <ExternalLink className="h-4 w-4" />
          </Link>
          <Button
            variant="ghost"
            size="icon"
            className="h-10 w-10 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-slate-800"
            title="Sign out"
            aria-label="Sign out"
            onClick={() => authClient.signOut()}
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      }
      kpiStrip={
        section === "team" ? (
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

          {/* SECTION: TEAM MEMBERS */}
          {section === "team" && (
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
          )}

          {/* SECTION: ROLES */}
          {section === "roles" && (
            <div className="space-y-4">
              {/* Role Modal (Create / Edit) */}
              {roleDraft && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                  <div className="relative my-8 w-full max-w-lg rounded-2xl border border-slate-800 bg-[#111726] p-6 shadow-2xl sm:p-8 text-slate-200">
                    <div className="mb-6 flex items-center justify-between border-b border-slate-800/80 pb-4">
                      <div>
                        <h2 className="text-lg font-bold text-white">
                          {roleDraft.id ? "Edit Role" : "Add New Role"}
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {roleDraft.id
                            ? "Rename this role across all assigned team member profiles."
                            : "Define a new role title and responsibility label for your organisation."}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setRoleDraft(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                        aria-label="Close modal"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                          Role Title *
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
                          className="border-slate-700/80 bg-[#0B101B]/80 text-white placeholder:text-slate-500"
                        />
                      </div>
                    </div>

                    {roleFormError && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-400">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{roleFormError}</span>
                      </div>
                    )}

                    <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-800/80 pt-4">
                      <Button
                        variant="outline"
                        onClick={() => setRoleDraft(null)}
                        className="border-slate-700 bg-transparent text-slate-300 hover:bg-slate-800 hover:text-white"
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
                          "Save Role"
                        ) : (
                          "Create Role"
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
                searchPlaceholder="Search roles by title..."
                filters={
                  <>
                    <Select
                      value={roleUsageFilter}
                      onValueChange={(v) => setRoleUsageFilter(v as "all" | "assigned" | "unassigned")}
                    >
                      <SelectTrigger className="h-10 w-[140px] sm:w-[160px] rounded-xl border-slate-800 bg-[#111726] text-xs font-medium text-slate-200 hover:border-slate-700">
                        <SelectValue placeholder="All statuses" />
                      </SelectTrigger>
                      <SelectContent className="border-slate-800 bg-[#111726] text-white">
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

              {/* Roles Table Card */}
              <div className="rounded-2xl border border-slate-800/80 bg-[#111726]/90 overflow-hidden shadow-xl shadow-black/20">
                <Table>
                  <TableHeader className="bg-[#0C121E]/60 border-b border-slate-800/80">
                    <TableRow className="border-slate-800/80 hover:bg-transparent">
                      <TableHead className="w-[36%] pl-6 py-4 font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Role
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Badge
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Assigned Members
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
                    {paginatedRoles.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={6} className="h-36 text-center text-sm text-slate-400">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <BriefcaseBusiness className="h-6 w-6 text-slate-500" />
                            <p className="font-medium text-white">
                              {roles.length === 0 ? "No roles defined yet" : "No roles match your criteria"}
                            </p>
                            <p className="text-xs text-slate-500">
                              {roles.length === 0
                                ? "Click Add Role in the top right to define your first role."
                                : "Try clearing your search query or filters."}
                            </p>
                            {(roleQuery || roleUsageFilter !== "all") && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="mt-2 border-slate-700 bg-slate-800 text-xs text-slate-200 hover:text-white"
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
                            className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
                          >
                            {/* Role Column */}
                            <TableCell className="pl-6 py-4">
                              <div className="flex items-center gap-3.5">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-xs font-bold text-indigo-400 ring-1 ring-indigo-500/25 shadow-sm">
                                  {getInitials(role.name)}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-white text-sm">
                                    {role.name}
                                  </p>
                                  <p className="truncate text-xs text-slate-400 mt-0.5">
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
                              <span className="inline-flex items-center rounded-full border border-blue-500/30 bg-blue-500/15 px-3 py-1 text-xs font-medium text-blue-400">
                                {role.name}
                              </span>
                            </TableCell>

                            {/* Assigned Members Column */}
                            <TableCell className="py-4">
                              {memberCount > 0 ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/15 px-3 py-1 text-xs font-medium text-purple-300">
                                  <Users className="h-3 w-3" />
                                  {memberCount} {memberCount === 1 ? "member" : "members"}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-slate-700/80 bg-slate-800/30 px-3 py-1 text-xs text-slate-400">
                                  <UserRound className="h-3 w-3" />
                                  No members
                                </span>
                              )}
                            </TableCell>

                            {/* Order Column */}
                            <TableCell className="py-4 font-mono text-sm font-medium text-slate-300">
                              {role.sortOrder}
                            </TableCell>

                            {/* Status Column */}
                            <TableCell className="py-4">
                              {memberCount > 0 ? (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                                  <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                                  Active
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400">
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
                                  title={`Edit ${role.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteRole(role)}
                                  title={`Delete ${role.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRoleFilter(role.name);
                                    selectSection("team");
                                  }}
                                  title={`View team members with role ${role.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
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
                  entityName="roles"
                />
              </div>
            </div>
          )}

          {/* SECTION: TEAMS */}
          {section === "teams" && (
            <div className="space-y-4">
              {/* Team Modal (Create / Edit) */}
              {teamDraft && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                  <div className="relative my-8 w-full max-w-lg rounded-2xl border border-slate-800 bg-[#111726] p-6 shadow-2xl sm:p-8 text-slate-200">
                    <div className="mb-6 flex items-center justify-between border-b border-slate-800/80 pb-4">
                      <div>
                        <h2 className="text-lg font-bold text-white">
                          {teamDraft.id ? "Edit Team" : "Add New Team"}
                        </h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {teamDraft.id
                            ? "Rename this functional squad across the directory."
                            : "Organise team members into functional squads or departments."}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setTeamDraft(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                        aria-label="Close modal"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-200">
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
                          className="border-slate-700/80 bg-[#0B101B]/80 text-white placeholder:text-slate-500"
                        />
                      </div>
                    </div>

                    {teamFormError && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-400">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{teamFormError}</span>
                      </div>
                    )}

                    <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-800/80 pt-4">
                      <Button
                        variant="outline"
                        onClick={() => setTeamDraft(null)}
                        className="border-slate-700 bg-transparent text-slate-300 hover:bg-slate-800 hover:text-white"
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
                      <SelectTrigger className="h-10 w-[140px] sm:w-[160px] rounded-xl border-slate-800 bg-[#111726] text-xs font-medium text-slate-200 hover:border-slate-700">
                        <SelectValue placeholder="All statuses" />
                      </SelectTrigger>
                      <SelectContent className="border-slate-800 bg-[#111726] text-white">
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

              {/* Teams Table Card */}
              <div className="rounded-2xl border border-slate-800/80 bg-[#111726]/90 overflow-hidden shadow-xl shadow-black/20">
                <Table>
                  <TableHeader className="bg-[#0C121E]/60 border-b border-slate-800/80">
                    <TableRow className="border-slate-800/80 hover:bg-transparent">
                      <TableHead className="w-[36%] pl-6 py-4 font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Team
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Badge
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Assigned Members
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
                    {paginatedOrgTeams.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={6} className="h-36 text-center text-sm text-slate-400">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <Layers3 className="h-6 w-6 text-slate-500" />
                            <p className="font-medium text-white">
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
                                className="mt-2 border-slate-700 bg-slate-800 text-xs text-slate-200 hover:text-white"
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
                            className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
                          >
                            {/* Team Column */}
                            <TableCell className="pl-6 py-4">
                              <div className="flex items-center gap-3.5">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-500/15 text-xs font-bold text-purple-400 ring-1 ring-purple-500/25 shadow-sm">
                                  {getInitials(team.name)}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-white text-sm">
                                    {team.name}
                                  </p>
                                  <p className="truncate text-xs text-slate-400 mt-0.5">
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
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/15 px-3 py-1 text-xs font-medium text-purple-300">
                                <Users className="h-3 w-3" />
                                {team.name}
                              </span>
                            </TableCell>

                            {/* Assigned Members Column */}
                            <TableCell className="py-4">
                              {memberCount > 0 ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/15 px-3 py-1 text-xs font-medium text-blue-400">
                                  <Users className="h-3 w-3" />
                                  {memberCount} {memberCount === 1 ? "member" : "members"}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-slate-700/80 bg-slate-800/30 px-3 py-1 text-xs text-slate-400">
                                  <UserRound className="h-3 w-3" />
                                  No members
                                </span>
                              )}
                            </TableCell>

                            {/* Order Column */}
                            <TableCell className="py-4 font-mono text-sm font-medium text-slate-300">
                              {team.sortOrder}
                            </TableCell>

                            {/* Status Column */}
                            <TableCell className="py-4">
                              {memberCount > 0 ? (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                                  <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                                  Active
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400">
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
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteOrgTeam(team)}
                                  title={`Delete ${team.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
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
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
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
          )}

          {/* SECTION: PROJECTS */}
          {section === "projects" && (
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
                      <SelectTrigger className="h-10 w-[140px] sm:w-[160px] rounded-xl border-slate-800 bg-[#111726] text-xs font-medium text-slate-200 hover:border-slate-700">
                        <SelectValue placeholder="All projects" />
                      </SelectTrigger>
                      <SelectContent className="border-slate-800 bg-[#111726] text-white">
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

              {/* Projects Table Card */}
              <div className="rounded-2xl border border-slate-800/80 bg-[#111726]/90 overflow-hidden shadow-xl shadow-black/20">
                <Table>
                  <TableHeader className="bg-[#0C121E]/60 border-b border-slate-800/80">
                    <TableRow className="border-slate-800/80 hover:bg-transparent">
                      <TableHead className="w-[34%] pl-6 py-4 font-semibold text-xs uppercase tracking-wider text-slate-400">Project</TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-400">Types</TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-400">Links</TableHead>
                      <TableHead className="w-20 font-semibold text-xs uppercase tracking-wider text-slate-400">Order</TableHead>
                      <TableHead className="w-28 font-semibold text-xs uppercase tracking-wider text-slate-400">Status</TableHead>
                      <TableHead className="w-32 pr-6 text-right font-semibold text-xs uppercase tracking-wider text-slate-400">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedProjects.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={6} className="h-36 text-center text-sm text-slate-400">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <FolderKanban className="h-6 w-6 text-slate-500" />
                            <p className="font-medium text-white">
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
                                className="mt-2 border-slate-700 bg-slate-800 text-xs text-slate-200 hover:text-white"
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
                          <TableRow key={project.id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                            <TableCell className="pl-6 py-4">
                              <div className="flex items-center gap-3.5 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-xs font-bold text-indigo-400 ring-1 ring-indigo-500/25 shadow-sm">
                                  {getInitials(project.name)}
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-white text-sm">{project.name}</p>
                                  <p className="truncate text-xs text-slate-400 mt-0.5 max-w-sm">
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
                                    className="inline-flex items-center rounded-full border border-blue-500/30 bg-blue-500/15 px-3 py-1 text-xs font-medium text-blue-400"
                                  >
                                    {type}
                                  </span>
                                ))}
                                {project.projectTypes.length === 0 && (
                                  <span className="inline-flex items-center rounded-full border border-dashed border-slate-700/80 bg-slate-800/30 px-3 py-1 text-xs text-slate-400">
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
                                    className="inline-flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 hover:underline truncate max-w-[220px]"
                                  >
                                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-300">App</span>
                                    <span className="truncate">{project.appLink}</span>
                                  </a>
                                )}
                                {project.webLink && (
                                  <a
                                    href={project.webLink}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 text-indigo-400 hover:text-indigo-300 hover:underline truncate max-w-[220px]"
                                  >
                                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] font-bold uppercase text-slate-300">Web</span>
                                    <span className="truncate">{project.webLink}</span>
                                  </a>
                                )}
                                {!project.appLink && !project.webLink && (
                                  <span className="inline-flex items-center rounded-full border border-dashed border-slate-700/80 bg-slate-800/30 px-3 py-1 text-xs text-slate-400 w-fit">
                                    No links
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell className="py-4 font-mono text-sm font-medium text-slate-300">
                              {project.sortOrder}
                            </TableCell>
                            <TableCell className="py-4">
                              {hasLive ? (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                                  <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                                  Live
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                                  <span className="h-2 w-2 rounded-full bg-indigo-400/60" />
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
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteProject(project)}
                                  title={`Remove ${project.name}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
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
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-40 transition-colors"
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
          )}

          {/* SECTION: CERTIFICATES */}
          {section === "certificates" && (
            <div className="space-y-4">
              {/* Issue / Edit Certificate Modal */}
              {certificateDraft && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                  <div className="relative my-8 w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-2xl sm:p-8">
                    <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
                      <div>
                        <h2 className="text-lg font-bold text-foreground">
                          {certificates.some(
                            (certificate) =>
                              certificate.id === certificateDraft.id.trim().toUpperCase(),
                          )
                            ? "Edit Certificate Record"
                            : "Issue New Certificate"}
                        </h2>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Recording a certificate makes it verifiable at /verify/&lt;id&gt;. The printed
                          PDF is still generated separately.
                        </p>
                        {certificateDraftIsDeleted && (
                          <p className="mt-2 rounded-md border border-amber-500/25 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                            This record is deleted and does not verify. Saving will restore it.
                          </p>
                        )}
                        {!certificateDraftIsDeleted && certificateDraftIsRevoked && (
                          <p className="mt-2 rounded-md border border-amber-500/25 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                            This record is revoked. Saving edits will not make it valid again — use
                            Reinstate for that.
                          </p>
                        )}
                      </div>
                      <button
                        onClick={() => setCertificateDraft(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        aria-label="Close modal"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">
                            Certificate ID *
                          </label>
                          <Input
                            placeholder="KV-FEL-2026-0001"
                            value={certificateDraft.id}
                            spellCheck={false}
                            className="font-mono uppercase"
                            onChange={(event) => {
                              const id = event.target.value;
                              const derived = certificateTypeFromId(id);
                              setCertificateDraft({
                                ...certificateDraft,
                                id,
                                ...(derived ? { type: derived } : {}),
                              });
                            }}
                          />
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            Must use the prefix for its type:{" "}
                            <span className="font-mono">
                              KV-{CERTIFICATE_TYPE_PREFIXES[certificateDraft.type]}-YYYY-NNNN
                            </span>
                          </p>
                        </div>

                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">
                            Certificate Type *
                          </label>
                          <Select
                            value={certificateDraft.type}
                            onValueChange={(value) => {
                              const type = value as CertificateType;
                              setCertificateDraft({
                                ...certificateDraft,
                                type,
                                id: retypeCertificateId(
                                  certificateDraft.id,
                                  CERTIFICATE_TYPE_PREFIXES[type],
                                ),
                              });
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                            <SelectContent>
                              {(Object.keys(CERTIFICATE_TYPE_LABELS) as CertificateType[]).map((type) => (
                                <SelectItem key={type} value={type}>
                                  {CERTIFICATE_TYPE_LABELS[type]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">
                          Recipient Name *
                        </label>
                        <Input
                          placeholder="As printed on the certificate"
                          value={certificateDraft.recipientName}
                          onChange={(event) =>
                            setCertificateDraft({
                              ...certificateDraft,
                              recipientName: event.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">
                            Programme
                          </label>
                          <Input
                            placeholder="e.g. Kavi Fellows · Cohort 04"
                            value={certificateDraft.programme}
                            onChange={(event) =>
                              setCertificateDraft({
                                ...certificateDraft,
                                programme: event.target.value,
                              })
                            }
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">
                            Role
                          </label>
                          <Input
                            placeholder="e.g. Software Engineering Intern"
                            value={certificateDraft.role}
                            onChange={(event) =>
                              setCertificateDraft({ ...certificateDraft, role: event.target.value })
                            }
                          />
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-3">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">
                            Start Date
                          </label>
                          <Input
                            type="date"
                            value={certificateDraft.startDate}
                            onChange={(event) =>
                              setCertificateDraft({
                                ...certificateDraft,
                                startDate: event.target.value,
                              })
                            }
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">
                            End Date
                          </label>
                          <Input
                            type="date"
                            value={certificateDraft.endDate}
                            onChange={(event) =>
                              setCertificateDraft({
                                ...certificateDraft,
                                endDate: event.target.value,
                              })
                            }
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">
                            Issued On *
                          </label>
                          <Input
                            type="date"
                            value={certificateDraft.issuedOn}
                            onChange={(event) =>
                              setCertificateDraft({
                                ...certificateDraft,
                                issuedOn: event.target.value,
                              })
                            }
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">
                          Summary
                        </label>
                        <textarea
                          className="flex min-h-[70px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          placeholder="Optional note shown on the verification page."
                          rows={3}
                          value={certificateDraft.summary}
                          onChange={(event) =>
                            setCertificateDraft({
                              ...certificateDraft,
                              summary: event.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    {certificateError && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{certificateError}</span>
                      </div>
                    )}

                    <div className="mt-6 flex items-center justify-end gap-3 border-t border-border pt-4">
                      <Button variant="outline" onClick={() => setCertificateDraft(null)}>
                        Cancel
                      </Button>
                      <Button
                        onClick={saveCertificate}
                        disabled={savingCertificate}
                        className="font-semibold"
                      >
                        {savingCertificate ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Save Certificate
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Revoke Confirmation Modal */}
              {revokeTarget && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
                  <div className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl">
                    <div className="mb-4 flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
                        <Ban className="h-5 w-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-foreground">Revoke certificate</h2>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          <span className="font-mono font-semibold text-foreground">{revokeTarget.id}</span>{" "}
                          will show as invalid on the public verification page, and the recipient
                          name will be hidden.
                        </p>
                      </div>
                    </div>

                    <label className="mb-1.5 block text-xs font-semibold text-foreground">
                      Reason (recorded internally)
                    </label>
                    <Input
                      placeholder="e.g. Issued in error"
                      value={revokeReason}
                      onChange={(event) => setRevokeReason(event.target.value)}
                    />

                    <div className="mt-6 flex items-center justify-end gap-3 border-t border-border pt-4">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setRevokeTarget(null);
                          setRevokeReason("");
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={confirmRevoke}
                        className="bg-destructive font-semibold text-destructive-foreground hover:bg-destructive/90"
                      >
                        <Ban className="mr-2 h-4 w-4" /> Revoke
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Search & Filter Toolbar */}
              <AdminToolbar
                searchQuery={certificateQuery}
                onSearchChange={setCertificateQuery}
                searchPlaceholder="Search by ID, recipient, or programme..."
                filters={
                  <>
                    <Select value={certificateStatusFilter} onValueChange={setCertificateStatusFilter}>
                      <SelectTrigger className="h-10 w-[150px] sm:w-[175px] rounded-xl border-slate-800 bg-[#111726] text-xs font-medium text-slate-200 hover:border-slate-700">
                        <SelectValue placeholder="All statuses" />
                      </SelectTrigger>
                      <SelectContent className="border-slate-800 bg-[#111726] text-white">
                        <SelectItem value="all">All statuses</SelectItem>
                        <SelectItem value="issued">Issued only</SelectItem>
                        <SelectItem value="revoked">
                          Revoked only{revokedCertificateCount ? ` (${revokedCertificateCount})` : ""}
                        </SelectItem>
                        <SelectItem value="deleted">
                          Deleted only{deletedCertificateCount ? ` (${deletedCertificateCount})` : ""}
                        </SelectItem>
                      </SelectContent>
                    </Select>

                    <Select
                      value={String(certPageSize)}
                      onValueChange={(v) => {
                        setCertPageSize(Number(v));
                        setCertPage(1);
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

              {/* Certificates Table Card */}
              <div className="rounded-2xl border border-slate-800/80 bg-[#111726]/90 overflow-hidden shadow-xl shadow-black/20">
                <Table>
                  <TableHeader className="bg-[#0C121E]/60 border-b border-slate-800/80">
                    <TableRow className="border-slate-800/80 hover:bg-transparent">
                      <TableHead className="w-[32%] pl-6 py-4 font-semibold text-xs uppercase tracking-wider text-slate-400">Certificate</TableHead>
                      <TableHead className="whitespace-nowrap font-semibold text-xs uppercase tracking-wider text-slate-400">Recipient</TableHead>
                      <TableHead className="whitespace-nowrap font-semibold text-xs uppercase tracking-wider text-slate-400">Issued</TableHead>
                      <TableHead className="whitespace-nowrap font-semibold text-xs uppercase tracking-wider text-slate-400">Status</TableHead>
                      <TableHead className="whitespace-nowrap font-semibold text-xs uppercase tracking-wider text-slate-400">PDF</TableHead>
                      <TableHead className="whitespace-nowrap pr-6 text-right font-semibold text-xs uppercase tracking-wider text-slate-400">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedCertificates.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={6} className="h-36 text-center text-sm text-slate-400">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <Award className="h-6 w-6 text-slate-500" />
                            <p className="font-medium text-white">
                              {certificates.length === 0
                                ? "No certificates recorded yet"
                                : "No certificates match your criteria"}
                            </p>
                            <p className="text-xs text-slate-500">
                              {certificates.length === 0
                                ? "Click Issue Certificate in the top right to create one."
                                : "Try clearing your search query or filters."}
                            </p>
                            {(certificateQuery || certificateStatusFilter !== "all") && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="mt-2 border-slate-700 bg-slate-800 text-xs text-slate-200 hover:text-white"
                                onClick={() => {
                                  setCertificateQuery("");
                                  setCertificateStatusFilter("all");
                                }}
                              >
                                Clear all filters
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : (
                      paginatedCertificates.map((certificate) => (
                        <TableRow key={certificate.id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                          <TableCell className="pl-6 py-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div
                                className={cn(
                                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 shadow-sm",
                                  certificate.status === "revoked"
                                    ? "bg-rose-500/15 text-rose-400 ring-rose-500/25"
                                    : "bg-indigo-500/15 text-indigo-400 ring-indigo-500/25",
                                )}
                              >
                                <Award className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-mono text-xs font-semibold text-white">
                                  {certificate.id}
                                </p>
                                <p className="truncate text-xs text-slate-400 mt-0.5">
                                  {certificate.title}
                                  {certificate.programme ? ` · ${certificate.programme}` : ""}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <p className="text-sm font-medium text-white">{certificate.recipient}</p>
                            {certificate.role && (
                              <p className="text-xs text-slate-400">{certificate.role}</p>
                            )}
                          </TableCell>
                          <TableCell className="py-4 whitespace-nowrap">
                            <span className="text-xs text-slate-200">
                              {formatCertificateDate(certificate.issuedOn)}
                            </span>
                            {(certificate.startDate || certificate.endDate) && (
                              <p className="text-[11px] text-slate-400">
                                {formatCertificatePeriod(certificate.startDate, certificate.endDate)}
                              </p>
                            )}
                          </TableCell>
                          <TableCell className="py-4">
                            {certificate.deletedAt ? (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                                  <span className="h-2 w-2 rounded-full bg-slate-500" />
                                  Deleted
                                </span>
                                <p className="text-[11px] text-slate-500">
                                  {formatCertificateDate(certificate.deletedAt.slice(0, 10))}
                                </p>
                              </div>
                            ) : certificate.status === "revoked" ? (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-400">
                                  <span className="h-2 w-2 rounded-full bg-rose-400 shadow-sm shadow-rose-400/50" />
                                  Revoked
                                </span>
                                {certificate.revokedOn && (
                                  <p className="text-[11px] text-slate-400">
                                    {formatCertificateDate(certificate.revokedOn)}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                                Issued
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="py-4">
                            {certificate.hasPdf ? (
                              <div className="space-y-0.5">
                                <a
                                  href={`/api/certificates/${encodeURIComponent(certificate.id)}/pdf`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-400 hover:text-indigo-300 hover:underline"
                                  title="Download the stored PDF"
                                >
                                  <FileText className="h-3.5 w-3.5" /> {formatFileSize(certificate.pdfSize)}
                                </a>
                                {certificate.pdfUploadedAt && (
                                  <p className="text-[10px] text-slate-400">
                                    {formatCertificateDate(certificate.pdfUploadedAt.slice(0, 10))}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="inline-flex items-center rounded-full border border-dashed border-slate-700/80 bg-slate-800/30 px-2.5 py-0.5 text-[11px] text-slate-400">
                                None
                              </span>
                            )}
                          </TableCell>
                          <TableCell className="pr-6 py-4 text-right">
                            <div className="flex justify-end gap-1 whitespace-nowrap">
                              {!certificate.deletedAt && (
                                <button
                                  type="button"
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                                  title="Open the public verification page"
                                  aria-label={`Open the verification page for ${certificate.id}`}
                                  onClick={() =>
                                    window.open(
                                      `/verify/${encodeURIComponent(certificate.id)}`,
                                      "_blank",
                                      "noopener",
                                    )
                                  }
                                >
                                  <ExternalLink className="h-4 w-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                                title="Edit this record"
                                aria-label={`Edit ${certificate.id}`}
                                onClick={() => {
                                  setCertificateError("");
                                  setCertificateDraft({
                                    id: certificate.id,
                                    type: certificate.type,
                                    recipientName: certificate.recipient,
                                    programme: certificate.programme ?? "",
                                    role: certificate.role ?? "",
                                    startDate: certificate.startDate ?? "",
                                    endDate: certificate.endDate ?? "",
                                    issuedOn: certificate.issuedOn,
                                    summary: certificate.summary ?? "",
                                  });
                                }}
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                                title={certificate.hasPdf ? "Replace the stored PDF" : "Attach the generated PDF"}
                                aria-label={`${certificate.hasPdf ? "Replace" : "Attach"} PDF for ${certificate.id}`}
                                onClick={() => uploadCertificatePdf(certificate)}
                              >
                                <Upload className="h-4 w-4" />
                              </button>
                              {certificate.hasPdf && (
                                <button
                                  type="button"
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                                  title="Remove the stored PDF"
                                  aria-label={`Remove PDF for ${certificate.id}`}
                                  onClick={() => deleteCertificatePdf(certificate)}
                                >
                                  <FileX className="h-4 w-4" />
                                </button>
                              )}
                              {certificate.deletedAt ? (
                                <button
                                  type="button"
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                                  title="Restore this certificate"
                                  aria-label={`Restore ${certificate.id}`}
                                  onClick={() => restoreCertificate(certificate)}
                                >
                                  <RotateCcw className="h-4 w-4" />
                                </button>
                              ) : (
                                <>
                                  {certificate.status === "revoked" ? (
                                    <button
                                      type="button"
                                      className="flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                                      title="Make this certificate valid again"
                                      onClick={() => reinstateCertificate(certificate)}
                                    >
                                      <RotateCcw className="h-3.5 w-3.5" /> Reinstate
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800 transition-colors"
                                      title="Revoke this certificate"
                                      aria-label={`Revoke ${certificate.id}`}
                                      onClick={() => {
                                        setRevokeReason("");
                                        setRevokeTarget(certificate);
                                      }}
                                    >
                                      <Ban className="h-4 w-4" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                                    title="Delete this record (recoverable)"
                                    aria-label={`Delete ${certificate.id}`}
                                    onClick={() => deleteCertificate(certificate)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </>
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
                  currentPage={certPage}
                  totalPages={totalCertPages}
                  totalItems={filteredCertificates.length}
                  pageSize={certPageSize}
                  onPageChange={setCertPage}
                  entityName="certificates"
                />
              </div>

              {revokedCertificateCount > 0 && (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Revoked certificates still resolve on the verification page, but they show as
                  invalid and hide the recipient name. Reinstate one to make it valid again.
                </p>
              )}

              {deletedCertificateCount > 0 && (
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {deletedCertificateCount} deleted{" "}
                  {deletedCertificateCount === 1 ? "record is" : "records are"} hidden from this
                  view and no longer verify. Choose “Deleted only” to restore one.
                </p>
              )}
            </div>
          )}

          {/* SECTION: SURVEY SERVICES */}
          {section === "survey" && (
            <div className="space-y-4">
              {surveyDraft && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                  <div className="relative my-8 w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-2xl sm:p-8">
                    <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
                      <div>
                        <h2 className="text-lg font-bold text-foreground">
                          {surveyDraft.index === null ? "Add survey service" : "Edit survey service"}
                        </h2>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          This card appears immediately on the public survey page.
                        </p>
                      </div>
                      <button
                        onClick={() => setSurveyDraft(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        aria-label="Close modal"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">
                            Side heading *
                          </label>
                          <Input
                            value={surveyDraft.tag}
                            onChange={(e) =>
                              setSurveyDraft({ ...surveyDraft, tag: e.target.value })
                            }
                            placeholder="e.g. Market Research"
                            maxLength={60}
                          />
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            Short label above the title. Keep it to two or three words.
                          </p>
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">
                            Icon
                          </label>
                          <Input
                            value={surveyDraft.icon}
                            onChange={(e) =>
                              setSurveyDraft({ ...surveyDraft, icon: e.target.value })
                            }
                            placeholder="📊"
                            maxLength={8}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">
                          Title *
                        </label>
                        <Input
                          value={surveyDraft.title}
                          onChange={(e) =>
                            setSurveyDraft({ ...surveyDraft, title: e.target.value })
                          }
                          placeholder="e.g. Market & brand research"
                          maxLength={120}
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">
                          Description *
                        </label>
                        <textarea
                          value={surveyDraft.summary}
                          onChange={(e) =>
                            setSurveyDraft({ ...surveyDraft, summary: e.target.value })
                          }
                          rows={3}
                          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          placeholder="What this service covers and who it is for."
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">
                          Service points *
                        </label>
                        <textarea
                          value={surveyDraft.servicesText}
                          onChange={(e) =>
                            setSurveyDraft({ ...surveyDraft, servicesText: e.target.value })
                          }
                          rows={8}
                          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          placeholder={"Household surveys\nCustomer satisfaction surveys\nMarket opportunity assessments"}
                        />
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          One point per line. Empty lines are ignored.
                        </p>
                      </div>

                      {surveyError && (
                        <p className="rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                          {surveyError}
                        </p>
                      )}
                    </div>

                    <div className="mt-6 flex items-center justify-end gap-2 border-t border-border pt-4">
                      <Button
                        variant="outline"
                        onClick={() => setSurveyDraft(null)}
                        disabled={savingSurvey}
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={() => void saveSurveyVertical()}
                        disabled={savingSurvey}
                        className="font-semibold"
                      >
                        {savingSurvey ? (
                          <>
                            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Saving…
                          </>
                        ) : (
                          "Save service"
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              <Card>
                <CardContent className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      Published to the survey frontend
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Adding, editing, reordering, hiding or removing a service saves immediately
                      through the shared API. Hidden services stay in this list but are removed
                      from the public page and enquiry form. The hero vertical count is updated
                      automatically.
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={`h-8 shrink-0 rounded-full px-3 text-xs font-semibold ${
                      surveyPublished
                        ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                    }`}
                  >
                    {surveyPublished ? "Published" : "Not published"}
                  </Badge>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Field team network</CardTitle>
                  <CardDescription>
                    Copy shown in the Surveyor &amp; Field Team Network section on the public
                    survey page.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-foreground">
                        Side heading *
                      </label>
                      <Input
                        value={networkDraft.eyebrow}
                        onChange={(e) =>
                          setNetworkDraft({ ...networkDraft, eyebrow: e.target.value })
                        }
                        placeholder="Surveyor & field team network"
                        maxLength={80}
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-foreground">
                        Title *
                      </label>
                      <Input
                        value={networkDraft.title}
                        onChange={(e) =>
                          setNetworkDraft({ ...networkDraft, title: e.target.value })
                        }
                        placeholder="A field network we are building deliberately"
                        maxLength={120}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-foreground">
                      Description *
                    </label>
                    <textarea
                      value={networkDraft.description}
                      onChange={(e) =>
                        setNetworkDraft({ ...networkDraft, description: e.target.value })
                      }
                      rows={3}
                      className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      placeholder="What this network covers and why it matters."
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-foreground">
                      Key requirements *
                    </label>
                    <textarea
                      value={networkDraft.requirements.join("\n")}
                      onChange={(e) =>
                        setNetworkDraft({
                          ...networkDraft,
                          requirements: e.target.value.split("\n"),
                        })
                      }
                      rows={8}
                      className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      placeholder={"Onboard individual surveyors and field researchers\nBuild location-based surveyor networks"}
                    />
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      One requirement per line. Empty lines are ignored.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-foreground">
                      Long-term objective *
                    </label>
                    <textarea
                      value={networkDraft.objective}
                      onChange={(e) =>
                        setNetworkDraft({ ...networkDraft, objective: e.target.value })
                      }
                      rows={3}
                      className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      placeholder="The long-term objective is to build a scalable field workforce."
                    />
                  </div>

                  <div className="flex justify-end border-t border-border pt-4">
                    <Button
                      onClick={() => void saveSurveyNetwork()}
                      disabled={savingSurvey}
                      className="font-semibold"
                    >
                      {savingSurvey ? (
                        <>
                          <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> Saving…
                        </>
                      ) : (
                        "Save field team network"
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between gap-3 pb-3">
                  <div>
                    <CardTitle className="text-sm">Internal leads &amp; connections</CardTitle>
                    <CardDescription className="mt-1">
                      Who is connected to us for work. Admin only — never shown on the public page.
                    </CardDescription>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setSection("settings")}>
                    Edit in Settings
                  </Button>
                </CardHeader>
                <CardContent>
                  {parseSurveyLeads(surveyOpportunities).length === 0 ? (
                    <p className="py-4 text-center text-sm text-muted-foreground">
                      No leads yet. Add them in Settings → Survey Opportunities.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {parseSurveyLeads(surveyOpportunities).map((lead, index) => (
                        <li
                          key={`${lead.name}-${index}`}
                          className="flex flex-col gap-1 rounded-xl border border-border bg-muted/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                            <Users className="h-3.5 w-3.5 text-primary" />
                            {lead.name}
                          </span>
                          {lead.note && (
                            <span className="text-xs text-muted-foreground">{lead.note}</span>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Public contact on /survey</CardTitle>
                  <CardDescription className="mt-1">
                    Shown to visitors in the enquiry section. Edit the survey content JSON to change it.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Business development
                    </p>
                    <p className="mt-1 text-sm font-semibold text-foreground">
                      {surveyContent.brand.contactName || "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Public email
                    </p>
                    {surveyContent.brand.contactEmail ? (
                      <a
                        href={`mailto:${surveyContent.brand.contactEmail}`}
                        className="mt-1 flex items-center gap-1.5 break-all text-sm font-semibold text-primary hover:underline"
                      >
                        <Link2 className="h-3.5 w-3.5 shrink-0" />
                        {surveyContent.brand.contactEmail}
                      </a>
                    ) : (
                      <p className="mt-1 text-sm text-muted-foreground">—</p>
                    )}
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Location
                    </p>
                    <p className="mt-1 text-sm font-semibold text-foreground">
                      {surveyContent.brand.location || "—"}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {surveyContent.verticals.length === 0 && (
                <Card>
                  <CardContent className="py-12 text-center text-sm text-muted-foreground">
                    No survey services yet. Add the first one.
                  </CardContent>
                </Card>
              )}

              <div className="space-y-3">
                {surveyContent.verticals.map((vertical, index) => (
                  <Card
                    key={`${vertical.title}-${index}`}
                    className={vertical.hidden ? "border-dashed opacity-75" : undefined}
                  >
                    <CardContent className="p-5">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-muted text-base">
                              {vertical.icon || "•"}
                            </span>
                            <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
                              {vertical.tag}
                            </span>
                            <Badge variant="outline" className="h-5 rounded-full px-2 text-[10px]">
                              {index + 1}
                            </Badge>
                            {vertical.hidden && (
                              <Badge
                                variant="outline"
                                className="h-5 rounded-full border-amber-500/30 bg-amber-500/10 px-2 text-[10px] text-amber-600 dark:text-amber-400"
                              >
                                Hidden
                              </Badge>
                            )}
                          </div>
                          <h3 className="mt-3 text-base font-semibold text-foreground">
                            {vertical.title}
                          </h3>
                          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
                            {vertical.summary}
                          </p>
                          <ul className="mt-3 flex flex-wrap gap-1.5">
                            {vertical.services.map((service) => (
                              <li
                                key={service}
                                className="rounded-full border border-border bg-muted/40 px-2.5 py-1 text-[11px] text-muted-foreground"
                              >
                                {service}
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="flex shrink-0 items-center gap-1 self-start">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            aria-label={
                              vertical.hidden
                                ? `Show ${vertical.title} on the survey page`
                                : `Hide ${vertical.title} from the survey page`
                            }
                            title={vertical.hidden ? "Show on survey page" : "Hide from survey page"}
                            disabled={savingSurvey}
                            onClick={() => void toggleSurveyVerticalVisibility(index)}
                          >
                            {vertical.hidden ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            aria-label={`Move ${vertical.title} up`}
                            disabled={savingSurvey || index === 0}
                            onClick={() => void moveSurveyVertical(index, -1)}
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            aria-label={`Move ${vertical.title} down`}
                            disabled={savingSurvey || index === surveyContent.verticals.length - 1}
                            onClick={() => void moveSurveyVertical(index, 1)}
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8"
                            disabled={savingSurvey}
                            onClick={() => {
                              setSurveyDraft(toSurveyVerticalDraft(vertical, index));
                              setSurveyError("");
                            }}
                          >
                            <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            aria-label={`Remove ${vertical.title}`}
                            disabled={savingSurvey}
                            onClick={() => void deleteSurveyVertical(index)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* SECTION: SURVEYORS */}
          {section === "surveyors" && (
            <div className="space-y-4">
              {/* Read-only submission modal */}
              {surveyorView && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                  <div className="relative my-8 w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-2xl sm:p-8">
                    <div className="mb-6 flex items-start justify-between gap-4 border-b border-border pb-4">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
                          Survey network registration
                        </p>
                        <h2 className="mt-1 text-lg font-bold text-foreground">
                          {surveyorView.name}
                        </h2>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Submitted {formatCertificateDate(surveyorView.createdAt.slice(0, 10))}
                        </p>
                      </div>
                      <button
                        onClick={() => setSurveyorView(null)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        aria-label="Close submission"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-5">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Email</p>
                          <a href={`mailto:${surveyorView.email}`} className="mt-1 block text-sm text-primary hover:underline">
                            {surveyorView.email}
                          </a>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Phone</p>
                          <a href={`tel:${surveyorView.phone}`} className="mt-1 block text-sm text-foreground hover:underline">
                            {surveyorView.phone}
                          </a>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Role</p>
                          <p className="mt-1 text-sm text-foreground">{SURVEYOR_ROLE_LABELS[surveyorView.role]}</p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Location</p>
                          <p className="mt-1 text-sm text-foreground">{surveyorView.location || "—"}</p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Availability</p>
                          <p className="mt-1 text-sm text-foreground">{surveyorView.availability || "—"}</p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Capacity</p>
                          <p className="mt-1 text-sm text-foreground">{surveyorView.capacity || "—"}</p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Status</p>
                          <Badge
                            variant="outline"
                            className={`mt-1 text-[10px] font-semibold uppercase tracking-wide ${SURVEYOR_STATUS_TONES[surveyorView.status]}`}
                          >
                            {SURVEYOR_STATUS_LABELS[surveyorView.status]}
                          </Badge>
                          {surveyorView.verifiedAt && (
                            <p className="mt-1 text-[10px] text-muted-foreground">
                              Verified {formatCertificateDate(surveyorView.verifiedAt.slice(0, 10))}
                            </p>
                          )}
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Coverage</p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {surveyorView.coverage.length > 0 ? (
                            surveyorView.coverage.map((place) => (
                              <span key={place} className="rounded-full border border-border bg-muted/50 px-2.5 py-1 text-[11px] text-muted-foreground">
                                {place}
                              </span>
                            ))
                          ) : (
                            <span className="text-sm text-muted-foreground">—</span>
                          )}
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Languages</p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {surveyorView.languages.length > 0 ? (
                            surveyorView.languages.map((language) => (
                              <span key={language} className="rounded-full border border-border bg-muted/50 px-2.5 py-1 text-[11px] text-muted-foreground">
                                {language}
                              </span>
                            ))
                          ) : (
                            <span className="text-sm text-muted-foreground">—</span>
                          )}
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Skills</p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {surveyorView.skills.length > 0 ? (
                            surveyorView.skills.map((skill) => (
                              <span key={skill} className="rounded-full border border-border bg-muted/50 px-2.5 py-1 text-[11px] text-muted-foreground">
                                {skill}
                              </span>
                            ))
                          ) : (
                            <span className="text-sm text-muted-foreground">—</span>
                          )}
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Experience</p>
                        <p className="mt-1 whitespace-pre-wrap rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-sm leading-relaxed text-foreground">
                          {surveyorView.experience || "—"}
                        </p>
                      </div>

                      {surveyorView.notes && (
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Internal notes</p>
                          <p className="mt-1 whitespace-pre-wrap rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-sm leading-relaxed text-foreground">
                            {surveyorView.notes}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="mt-6 flex items-center justify-end gap-2 border-t border-border pt-4">
                      <Button variant="outline" onClick={() => setSurveyorView(null)}>
                        Close
                      </Button>
                      <Button
                        onClick={() => {
                          setSurveyorError("");
                          setCoveragePick("");
                          setSurveyorDraft(toSurveyorDraft(surveyorView));
                          setSurveyorView(null);
                        }}
                        className="font-semibold"
                      >
                        <Pencil className="mr-1.5 h-4 w-4" /> Edit profile
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Audit history modal */}
              {auditSurveyor && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                  <div className="relative my-8 w-full max-w-xl rounded-2xl border border-border bg-card p-6 shadow-2xl sm:p-8">
                    <div className="mb-5 flex items-start justify-between gap-4 border-b border-border pb-4">
                      <div>
                        <h2 className="text-lg font-bold text-foreground">Profile history</h2>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {auditSurveyor.name} · {auditSurveyor.email}
                        </p>
                      </div>
                      <button
                        onClick={() => setAuditSurveyor(null)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        aria-label="Close audit history"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {auditLoading ? (
                      <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading history…
                      </div>
                    ) : auditEntries.length === 0 ? (
                      <p className="py-8 text-center text-sm text-muted-foreground">
                        No recorded changes yet. New verifications and edits appear here.
                      </p>
                    ) : (
                      <ol className="space-y-3">
                        {auditEntries.map((entry) => (
                          <li key={entry.id} className="rounded-lg border border-border bg-muted/30 px-3 py-2.5">
                            <div className="flex items-center justify-between gap-3">
                              <span className="text-xs font-semibold capitalize text-foreground">
                                {entry.action}
                              </span>
                              <span className="text-[10px] text-muted-foreground">
                                {new Date(entry.createdAt).toLocaleString("en-IN")}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">{entry.detail}</p>
                            <p className="mt-0.5 text-[10px] text-muted-foreground/80">
                              by {entry.actorEmail || "system"}
                            </p>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                </div>
              )}

              {/* Add / Edit Surveyor Modal */}
              {surveyorDraft && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                  <div className="relative my-8 w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-2xl sm:p-8">
                    <div className="mb-6 flex items-center justify-between border-b border-border pb-4">
                      <div>
                        <h2 className="text-lg font-bold text-foreground">
                          {surveyorDraft.id ? "Edit Surveyor Profile" : "Add Surveyor"}
                        </h2>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Field network profile. Location and languages decide which projects they
                          can be considered for.
                        </p>
                      </div>
                      <button
                        onClick={() => setSurveyorDraft(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        aria-label="Close modal"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">Name *</label>
                          <Input
                            value={surveyorDraft.name}
                            onChange={(e) => setSurveyorDraft({ ...surveyorDraft, name: e.target.value })}
                            placeholder="Full name"
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">Phone *</label>
                          <Input
                            value={surveyorDraft.phone}
                            onChange={(e) => setSurveyorDraft({ ...surveyorDraft, phone: e.target.value })}
                            placeholder="+91 …"
                          />
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">Email *</label>
                          <Input
                            type="email"
                            value={surveyorDraft.email}
                            onChange={(e) => setSurveyorDraft({ ...surveyorDraft, email: e.target.value })}
                            placeholder="surveyor@example.com"
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">Location</label>
                          <SearchableSelect
                            value={surveyorDraft.location || undefined}
                            onValueChange={(value) =>
                              setSurveyorDraft({ ...surveyorDraft, location: value })
                            }
                            options={locationOptions}
                            placeholder="Select city / town"
                            searchPlaceholder="Search district or town…"
                          />
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">Role</label>
                          <SearchableSelect
                            value={surveyorDraft.role}
                            onValueChange={(value) =>
                              setSurveyorDraft({ ...surveyorDraft, role: value as SurveyorRole })
                            }
                            options={SURVEYOR_ROLES.map((role) => ({
                              value: role,
                              label: SURVEYOR_ROLE_LABELS[role],
                            }))}
                            placeholder="Select role"
                            searchPlaceholder="Search role…"
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">
                            Coverage
                          </label>
                          <SearchableSelect
                            value={coveragePick}
                            onValueChange={(value) => {
                              const current = splitCoverageList(surveyorDraft.coverage);
                              if (!current.includes(value)) {
                                setSurveyorDraft({
                                  ...surveyorDraft,
                                  coverage: [...current, value].join("; "),
                                });
                              }
                              setCoveragePick("");
                            }}
                            options={locationOptions}
                            placeholder="Add coverage area"
                            searchPlaceholder="Search district or town…"
                          />
                          {splitCoverageList(surveyorDraft.coverage).length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {splitCoverageList(surveyorDraft.coverage).map((place) => (
                                <span
                                  key={place}
                                  className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-[11px] text-muted-foreground"
                                >
                                  {place}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSurveyorDraft({
                                        ...surveyorDraft,
                                        coverage: splitCoverageList(surveyorDraft.coverage)
                                          .filter((item) => item !== place)
                                          .join("; "),
                                      })
                                    }
                                    aria-label={`Remove ${place} from coverage`}
                                    className="text-muted-foreground hover:text-destructive"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </span>
                              ))}
                            </div>
                          )}
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            Add every district or town this person can cover.
                          </p>
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">Availability</label>
                          <Input
                            value={surveyorDraft.availability}
                            onChange={(e) => setSurveyorDraft({ ...surveyorDraft, availability: e.target.value })}
                            placeholder="Immediate, weekdays, project-based"
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">Capacity</label>
                          <Input
                            value={surveyorDraft.capacity}
                            onChange={(e) => setSurveyorDraft({ ...surveyorDraft, capacity: e.target.value })}
                            placeholder="20 responses/day, 1 district/week"
                          />
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">
                            Languages
                          </label>
                          <Input
                            value={surveyorDraft.languages}
                            onChange={(e) => setSurveyorDraft({ ...surveyorDraft, languages: e.target.value })}
                            placeholder="Telugu, Hindi, English"
                          />
                          <p className="mt-1 text-[11px] text-muted-foreground">Comma separated</p>
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-foreground">Skills</label>
                          <Input
                            value={surveyorDraft.skills}
                            onChange={(e) => setSurveyorDraft({ ...surveyorDraft, skills: e.target.value })}
                            placeholder="Household surveys, CAPI, back-checking"
                          />
                          <p className="mt-1 text-[11px] text-muted-foreground">Comma separated</p>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">Status</label>
                        <SearchableSelect
                          value={surveyorDraft.status}
                          onValueChange={(value) =>
                            setSurveyorDraft({ ...surveyorDraft, status: value as SurveyorStatus })
                          }
                          options={(Object.keys(SURVEYOR_STATUS_LABELS) as SurveyorStatus[]).map(
                            (status) => ({
                              value: status,
                              label: SURVEYOR_STATUS_LABELS[status],
                            }),
                          )}
                          placeholder="Select status"
                          searchPlaceholder="Search status…"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">Experience</label>
                        <textarea
                          className="flex min-h-[70px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          rows={3}
                          value={surveyorDraft.experience}
                          onChange={(e) =>
                            setSurveyorDraft({ ...surveyorDraft, experience: e.target.value })
                          }
                          placeholder="Surveys run, sectors covered, years of field work."
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">
                          Internal notes
                        </label>
                        <textarea
                          className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          rows={2}
                          value={surveyorDraft.notes}
                          onChange={(e) => setSurveyorDraft({ ...surveyorDraft, notes: e.target.value })}
                          placeholder="References checked, availability, payment terms. Never shown publicly."
                        />
                      </div>
                    </div>

                    {surveyorError && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{surveyorError}</span>
                      </div>
                    )}

                    <div className="mt-6 flex items-center justify-end gap-3 border-t border-border pt-4">
                      <Button variant="outline" onClick={() => setSurveyorDraft(null)}>
                        Cancel
                      </Button>
                      <Button onClick={saveSurveyor} disabled={savingSurveyor} className="font-semibold">
                        {savingSurveyor ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Save Surveyor
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* Filters */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1 sm:max-w-sm">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, email, role, location…"
                    value={surveyorQuery}
                    onChange={(e) => setSurveyorQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select value={surveyorStatusFilter} onValueChange={setSurveyorStatusFilter}>
                  <SelectTrigger className="w-full sm:w-[190px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    {(Object.keys(SURVEYOR_STATUS_LABELS) as SurveyorStatus[]).map((status) => (
                      <SelectItem key={status} value={status}>
                        {SURVEYOR_STATUS_LABELS[status]}
                        {surveyorStatusCounts[status] ? ` (${surveyorStatusCounts[status]})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={surveyorRoleFilter} onValueChange={setSurveyorRoleFilter}>
                  <SelectTrigger className="w-full sm:w-[190px]">
                    <SelectValue placeholder="Role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All roles</SelectItem>
                    {SURVEYOR_ROLES.map((role) => (
                      <SelectItem key={role} value={role}>
                        {SURVEYOR_ROLE_LABELS[role]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <a
                  href="/api/surveyors/export.csv"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  <Download className="mr-1.5 h-3.5 w-3.5" /> Export CSV
                </a>
                <div className="text-xs text-muted-foreground sm:ml-auto">
                  Showing {filteredSurveyors.length} of {surveyors.length}
                </div>
              </div>

              {/* Surveyors Table */}
              <div className="rounded-2xl border border-slate-800/80 bg-[#111726]/90 shadow-sm overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead className="w-full pl-5 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Surveyor</TableHead>
                      <TableHead className="whitespace-nowrap font-semibold text-xs uppercase tracking-wider text-muted-foreground">Location</TableHead>
                      <TableHead className="whitespace-nowrap font-semibold text-xs uppercase tracking-wider text-muted-foreground">Languages</TableHead>
                      <TableHead className="whitespace-nowrap font-semibold text-xs uppercase tracking-wider text-muted-foreground">Status</TableHead>
                      <TableHead className="whitespace-nowrap pr-5 text-right font-semibold text-xs uppercase tracking-wider text-muted-foreground">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSurveyors.map((surveyor) => (
                      <TableRow key={surveyor.id} className="border-border hover:bg-muted/30 transition-colors">
                        <TableCell className="pl-5 py-3.5 max-w-0">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                              {getInitials(surveyor.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-foreground">
                                {surveyor.name}
                              </p>
                              <p className="truncate text-[11px] font-medium text-primary">
                                {SURVEYOR_ROLE_LABELS[surveyor.role]}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">{surveyor.email}</p>
                              <p className="truncate text-[11px] text-muted-foreground/80">
                                {surveyor.phone}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-3.5">
                          <span className="text-xs text-foreground">{surveyor.location || "—"}</span>
                          {surveyor.coverage.length > 0 && (
                            <p className="mt-0.5 max-w-[220px] truncate text-[10px] text-muted-foreground">
                              {surveyor.coverage.join(" · ")}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="py-3.5">
                          <div className="flex flex-wrap gap-1">
                            {surveyor.languages.slice(0, 3).map((language) => (
                              <span
                                key={language}
                                className="rounded-full border border-border bg-muted/50 px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
                              >
                                {language}
                              </span>
                            ))}
                            {surveyor.languages.length > 3 && (
                              <span className="text-[10px] text-muted-foreground">
                                +{surveyor.languages.length - 3}
                              </span>
                            )}
                            {surveyor.languages.length === 0 && (
                              <span className="text-xs text-muted-foreground/60">—</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="py-3.5">
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-semibold uppercase tracking-wide ${SURVEYOR_STATUS_TONES[surveyor.status]}`}
                          >
                            {SURVEYOR_STATUS_LABELS[surveyor.status]}
                          </Badge>
                          {surveyor.verifiedAt && (
                            <p className="mt-1 text-[10px] text-muted-foreground">
                              {formatCertificateDate(surveyor.verifiedAt.slice(0, 10))}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="pr-5 py-3.5 text-right">
                          <div className="flex justify-end gap-1 whitespace-nowrap">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                              title="View submission"
                              aria-label={`View submission from ${surveyor.name}`}
                              onClick={() => setSurveyorView(surveyor)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                            {surveyor.status !== "verified" && surveyor.status !== "active" && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 px-2 text-xs text-emerald-600 hover:bg-emerald-500/10 hover:text-emerald-600 dark:text-emerald-400"
                                title="Mark as verified"
                                aria-label={`Verify ${surveyor.name}`}
                                onClick={() => setSurveyorStatus(surveyor, "verified")}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                              title="Profile history"
                              aria-label={`History for ${surveyor.name}`}
                              onClick={() => void openSurveyorAudit(surveyor)}
                            >
                              <History className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                              title="Edit profile"
                              aria-label={`Edit ${surveyor.name}`}
                              onClick={() => {
                                setSurveyorError("");
                                setCoveragePick("");
                                setSurveyorDraft(toSurveyorDraft(surveyor));
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                              title="Remove from network"
                              aria-label={`Remove ${surveyor.name}`}
                              onClick={() => deleteSurveyor(surveyor)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredSurveyors.length === 0 && (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={5} className="h-32 text-center text-sm text-muted-foreground">
                          {surveyors.length === 0
                            ? "No surveyors yet. Registrations from the survey page appear here."
                            : "No surveyors match this filter."}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              <p className="text-xs leading-relaxed text-muted-foreground">
                Registrations from the survey page arrive with status <strong>Applied</strong>.
                Verify a profile after checking references, then mark it active when the person is
                available for assignment.
              </p>
            </div>
          )}

          {/* SECTION: SURVEY ENQUIRIES */}
          {section === "enquiries" && (
            <div className="space-y-4">
              {/* Read-only submission modal */}
              {enquiryView && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                  <div className="relative my-8 w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-2xl sm:p-8">
                    <div className="mb-6 flex items-start justify-between gap-4 border-b border-border pb-4">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
                          Client project enquiry
                        </p>
                        <h2 className="mt-1 text-lg font-bold text-foreground">
                          {enquiryView.name}
                        </h2>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Submitted {formatCertificateDate(enquiryView.createdAt.slice(0, 10))}
                        </p>
                      </div>
                      <button
                        onClick={() => setEnquiryView(null)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        aria-label="Close submission"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Organisation</p>
                          <p className="mt-1 text-sm text-foreground">{enquiryView.organisation || "—"}</p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Service</p>
                          <p className="mt-1 text-sm text-foreground">{enquiryView.service || "Not specified"}</p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Email</p>
                          <a href={`mailto:${enquiryView.email}`} className="mt-1 block text-sm text-primary hover:underline">
                            {enquiryView.email}
                          </a>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Phone</p>
                          <a href={`tel:${enquiryView.phone}`} className="mt-1 block text-sm text-foreground hover:underline">
                            {enquiryView.phone}
                          </a>
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Message</p>
                        <p className="mt-1 whitespace-pre-wrap rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-sm leading-relaxed text-foreground">
                          {enquiryView.message}
                        </p>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Status</p>
                        <Badge
                          variant="outline"
                          className={`mt-1 text-[10px] font-semibold uppercase tracking-wide ${SURVEY_ENQUIRY_STATUS_TONES[enquiryView.status]}`}
                        >
                          {SURVEY_ENQUIRY_STATUS_LABELS[enquiryView.status]}
                        </Badge>
                      </div>

                      {enquiryView.notes && (
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Internal notes</p>
                          <p className="mt-1 whitespace-pre-wrap rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-sm leading-relaxed text-foreground">
                            {enquiryView.notes}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="mt-6 flex items-center justify-end gap-2 border-t border-border pt-4">
                      <Button variant="outline" onClick={() => setEnquiryView(null)}>
                        Close
                      </Button>
                      <Button
                        onClick={() => {
                          setEnquiryError("");
                          setEnquiryDraft({ ...enquiryView });
                          setEnquiryView(null);
                        }}
                        className="font-semibold"
                      >
                        <Pencil className="mr-1.5 h-4 w-4" /> Update enquiry
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {enquiryDraft && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                  <div className="relative my-8 w-full max-w-2xl rounded-2xl border border-border bg-card p-6 shadow-2xl sm:p-8">
                    <div className="mb-6 flex items-start justify-between gap-4 border-b border-border pb-4">
                      <div>
                        <h2 className="text-lg font-bold text-foreground">Project Enquiry</h2>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          Received {formatCertificateDate(enquiryDraft.createdAt.slice(0, 10))}
                        </p>
                      </div>
                      <button
                        onClick={() => setEnquiryDraft(null)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        aria-label="Close modal"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Name</p>
                          <p className="mt-1 text-sm font-medium text-foreground">{enquiryDraft.name}</p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Organisation</p>
                          <p className="mt-1 text-sm text-foreground">{enquiryDraft.organisation || "—"}</p>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Email</p>
                          <a href={`mailto:${enquiryDraft.email}`} className="mt-1 block text-sm text-primary hover:underline">
                            {enquiryDraft.email}
                          </a>
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Phone</p>
                          <a href={`tel:${enquiryDraft.phone}`} className="mt-1 block text-sm text-foreground hover:underline">
                            {enquiryDraft.phone}
                          </a>
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Service</p>
                        <p className="mt-1 text-sm text-foreground">{enquiryDraft.service || "Not specified"}</p>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Message</p>
                        <p className="mt-1 whitespace-pre-wrap rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-sm leading-relaxed text-foreground">
                          {enquiryDraft.message}
                        </p>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">Status</label>
                        <Select
                          value={enquiryDraft.status}
                          onValueChange={(value) =>
                            setEnquiryDraft({ ...enquiryDraft, status: value as SurveyEnquiryStatus })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select status" />
                          </SelectTrigger>
                          <SelectContent>
                            {SURVEY_ENQUIRY_STATUSES.map((status) => (
                              <SelectItem key={status} value={status}>
                                {SURVEY_ENQUIRY_STATUS_LABELS[status]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-foreground">Internal notes</label>
                        <textarea
                          className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          rows={3}
                          value={enquiryDraft.notes}
                          onChange={(e) => setEnquiryDraft({ ...enquiryDraft, notes: e.target.value })}
                          placeholder="Call outcome, scope discussed, next follow-up. Never shown publicly."
                        />
                      </div>
                    </div>

                    {enquiryError && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{enquiryError}</span>
                      </div>
                    )}

                    <div className="mt-6 flex items-center justify-end gap-3 border-t border-border pt-4">
                      <Button variant="outline" onClick={() => setEnquiryDraft(null)}>
                        Cancel
                      </Button>
                      <Button onClick={saveEnquiry} disabled={savingEnquiry} className="font-semibold">
                        {savingEnquiry ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Save Enquiry
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1 sm:max-w-sm">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, email, organisation…"
                    value={enquiryQuery}
                    onChange={(e) => setEnquiryQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select value={enquiryStatusFilter} onValueChange={setEnquiryStatusFilter}>
                  <SelectTrigger className="w-full sm:w-[190px]">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    {SURVEY_ENQUIRY_STATUSES.map((status) => (
                      <SelectItem key={status} value={status}>
                        {SURVEY_ENQUIRY_STATUS_LABELS[status]}
                        {enquiryStatusCounts[status] ? ` (${enquiryStatusCounts[status]})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <a
                  href="/api/survey/enquiries/export.csv"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  <Download className="mr-1.5 h-3.5 w-3.5" /> Export CSV
                </a>
                <div className="text-xs text-muted-foreground sm:ml-auto">
                  Showing {filteredEnquiries.length} of {enquiries.length}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800/80 bg-[#111726]/90 shadow-sm overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow className="border-border hover:bg-transparent">
                      <TableHead className="w-full pl-5 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Enquiry</TableHead>
                      <TableHead className="whitespace-nowrap font-semibold text-xs uppercase tracking-wider text-muted-foreground">Organisation / service</TableHead>
                      <TableHead className="whitespace-nowrap font-semibold text-xs uppercase tracking-wider text-muted-foreground">Received</TableHead>
                      <TableHead className="whitespace-nowrap font-semibold text-xs uppercase tracking-wider text-muted-foreground">Status</TableHead>
                      <TableHead className="whitespace-nowrap pr-5 text-right font-semibold text-xs uppercase tracking-wider text-muted-foreground">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredEnquiries.map((enquiry) => (
                      <TableRow key={enquiry.id} className="border-border hover:bg-muted/30 transition-colors">
                        <TableCell className="pl-5 py-3.5 max-w-0">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                              {getInitials(enquiry.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-foreground">{enquiry.name}</p>
                              <p className="truncate text-xs text-muted-foreground">{enquiry.email}</p>
                              <p className="truncate text-[11px] text-muted-foreground/80">{enquiry.phone}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-3.5 max-w-[260px]">
                          <p className="truncate text-xs font-medium text-foreground">{enquiry.organisation || "—"}</p>
                          <p className="truncate text-[11px] text-muted-foreground">{enquiry.service || "Not specified"}</p>
                          <p className="mt-0.5 truncate text-[11px] text-muted-foreground/80">{enquiry.message}</p>
                        </TableCell>
                        <TableCell className="py-3.5 whitespace-nowrap text-xs text-foreground">
                          {formatCertificateDate(enquiry.createdAt.slice(0, 10))}
                        </TableCell>
                        <TableCell className="py-3.5">
                          <Badge
                            variant="outline"
                            className={`text-[10px] font-semibold uppercase tracking-wide ${SURVEY_ENQUIRY_STATUS_TONES[enquiry.status]}`}
                          >
                            {SURVEY_ENQUIRY_STATUS_LABELS[enquiry.status]}
                          </Badge>
                        </TableCell>
                        <TableCell className="pr-5 py-3.5 text-right">
                          <div className="flex justify-end gap-1 whitespace-nowrap">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                              title="View submission"
                              aria-label={`View submission from ${enquiry.name}`}
                              onClick={() => setEnquiryView(enquiry)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
                              title="Open enquiry"
                              aria-label={`Open enquiry from ${enquiry.name}`}
                              onClick={() => {
                                setEnquiryError("");
                                setEnquiryDraft({ ...enquiry });
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                              title="Delete enquiry"
                              aria-label={`Delete enquiry from ${enquiry.name}`}
                              onClick={() => deleteEnquiry(enquiry)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {filteredEnquiries.length === 0 && (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={5} className="h-32 text-center text-sm text-muted-foreground">
                          {enquiries.length === 0
                            ? "No client enquiries yet. Submissions from the survey page appear here."
                            : "No enquiries match this filter."}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              <p className="text-xs leading-relaxed text-muted-foreground">
                Enquiries are stored before the notification email is sent, so a mail outage does
                not lose a lead. Internal notes never appear on the public site.
              </p>
            </div>
          )}

          {/* SECTION: ADMINISTRATORS */}
          {/* SECTION: SOCIAL AGENT */}
          {section === "social" && <SocialPanel />}

          {section === "admins" && (
            <div className="space-y-4">
              {/* Grant Admin Modal */}
              {adminDraft && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
                  <div className="relative my-8 w-full max-w-lg rounded-2xl border border-slate-800 bg-[#111726] p-6 shadow-2xl sm:p-8 text-slate-200">
                    <div className="mb-6 flex items-center justify-between border-b border-slate-800/80 pb-4">
                      <div>
                        <h2 className="text-lg font-bold text-white">Grant Administrator Privileges</h2>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Administrators have full capabilities to manage team members, roles, teams, and site settings.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAdminDraft(null)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
                        aria-label="Close modal"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="mb-1.5 block text-xs font-semibold text-slate-200">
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
                          className="border-slate-700/80 bg-[#0B101B]/80 text-white placeholder:text-slate-500"
                        />
                      </div>
                    </div>

                    {adminFormError && (
                      <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-400">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{adminFormError}</span>
                      </div>
                    )}

                    <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-800/80 pt-4">
                      <Button
                        variant="outline"
                        onClick={() => setAdminDraft(null)}
                        className="border-slate-700 bg-transparent text-slate-300 hover:bg-slate-800 hover:text-white"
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

              {/* Search & Filter Toolbar */}
              <AdminToolbar
                searchQuery={adminQuery}
                onSearchChange={setAdminQuery}
                searchPlaceholder="Search administrators by email..."
                filters={
                  <>
                    <Select
                      value={adminSourceFilter}
                      onValueChange={(v) => setAdminSourceFilter(v as "all" | "env" | "db")}
                    >
                      <SelectTrigger className="h-10 w-[150px] sm:w-[170px] rounded-xl border-slate-800 bg-[#111726] text-xs font-medium text-slate-200 hover:border-slate-700">
                        <SelectValue placeholder="All sources" />
                      </SelectTrigger>
                      <SelectContent className="border-slate-800 bg-[#111726] text-white">
                        <SelectItem value="all">All sources</SelectItem>
                        <SelectItem value="env">System (Env)</SelectItem>
                        <SelectItem value="db">Database</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select
                      value={String(adminPageSize)}
                      onValueChange={(v) => {
                        setAdminPageSize(Number(v));
                        setAdminPage(1);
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

              {/* Admins Table Card */}
              <div className="rounded-2xl border border-slate-800/80 bg-[#111726]/90 overflow-hidden shadow-xl shadow-black/20">
                <Table>
                  <TableHeader className="bg-[#0C121E]/60 border-b border-slate-800/80">
                    <TableRow className="border-slate-800/80 hover:bg-transparent">
                      <TableHead className="w-[42%] pl-6 py-4 font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Administrator
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Source
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Access Level
                      </TableHead>
                      <TableHead className="w-28 font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Status
                      </TableHead>
                      <TableHead className="w-28 pr-6 text-right font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedAdmins.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={5} className="h-36 text-center text-sm text-slate-400">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <ShieldCheck className="h-6 w-6 text-slate-500" />
                            <p className="font-medium text-white">No administrators match your criteria</p>
                            <p className="text-xs text-slate-500">Try clearing your search query or filters.</p>
                            {(adminQuery || adminSourceFilter !== "all") && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="mt-2 border-slate-700 bg-slate-800 text-xs text-slate-200 hover:text-white"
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
                          className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
                        >
                          <TableCell className="pl-6 py-4">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/25 shadow-sm">
                                <ShieldCheck className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-white text-sm">{admin.email}</p>
                                <p className="truncate text-xs text-slate-400 mt-0.5">
                                  {admin.source === "env"
                                    ? "Configured in server environment"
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
                                  ? "border-cyan-500/30 bg-cyan-500/15 text-cyan-400"
                                  : "border-purple-500/30 bg-purple-500/15 text-purple-300",
                              )}
                            >
                              {admin.source === "env" ? "System (Env)" : "Database"}
                            </span>
                          </TableCell>
                          <TableCell className="py-4">
                            <span className="inline-flex items-center rounded-full border border-blue-500/30 bg-blue-500/15 px-3 py-1 text-xs font-medium text-blue-400">
                              Full Admin
                            </span>
                          </TableCell>
                          <TableCell className="py-4">
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                              <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                              Active
                            </span>
                          </TableCell>
                          <TableCell className="pr-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              {admin.source === "db" ? (
                                <button
                                  type="button"
                                  onClick={() => removeAdmin(admin.email)}
                                  title={`Revoke admin access for ${admin.email}`}
                                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              ) : (
                                <span
                                  className="inline-flex items-center rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500"
                                  title="Managed via environment variables"
                                >
                                  Protected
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
          )}

          {/* SECTION: SETTINGS */}
          {section === "settings" && (
            <div className="space-y-6">
              {/* Toolbar for Live Pages */}
              <AdminToolbar
                searchQuery={settingsPageQuery}
                onSearchChange={setSettingsPageQuery}
                searchPlaceholder="Filter public pages by name, route, or description..."
                filters={
                  <Select
                    value={settingsPageStatusFilter}
                    onValueChange={(v) => setSettingsPageStatusFilter(v as "all" | "published" | "hidden")}
                  >
                    <SelectTrigger className="h-10 w-[150px] sm:w-[170px] rounded-xl border-slate-800 bg-[#111726] text-xs font-medium text-slate-200 hover:border-slate-700">
                      <SelectValue placeholder="All pages" />
                    </SelectTrigger>
                    <SelectContent className="border-slate-800 bg-[#111726] text-white">
                      <SelectItem value="all">All pages</SelectItem>
                      <SelectItem value="published">Published only</SelectItem>
                      <SelectItem value="hidden">Hidden only</SelectItem>
                    </SelectContent>
                  </Select>
                }
              />

              {/* Live Pages Visibility Table */}
              <div className="rounded-2xl border border-slate-800/80 bg-[#111726]/90 overflow-hidden shadow-xl shadow-black/20">
                <Table>
                  <TableHeader className="bg-[#0C121E]/60 border-b border-slate-800/80">
                    <TableRow className="border-slate-800/80 hover:bg-transparent">
                      <TableHead className="w-[45%] pl-6 py-4 font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Public Page
                      </TableHead>
                      <TableHead className="font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Route
                      </TableHead>
                      <TableHead className="w-32 font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Status
                      </TableHead>
                      <TableHead className="w-36 pr-6 text-right font-semibold text-xs uppercase tracking-wider text-slate-400">
                        Visibility
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPageSwitches.length === 0 ? (
                      <TableRow className="hover:bg-transparent">
                        <TableCell colSpan={4} className="h-32 text-center text-sm text-slate-400">
                          No pages match your filter.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredPageSwitches.map((item) => {
                        const enabled = pageVisibility?.[item.key] ?? false;

                        return (
                          <TableRow
                            key={item.key}
                            className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
                          >
                            <TableCell className="pl-6 py-4">
                              <div className="flex items-center gap-3.5 min-w-0">
                                <div
                                  className={cn(
                                    "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 shadow-sm",
                                    enabled
                                      ? "bg-emerald-500/15 text-emerald-400 ring-emerald-500/25"
                                      : "bg-slate-800/80 text-slate-400 ring-slate-700/60",
                                  )}
                                >
                                  <Globe className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold text-white text-sm">{item.label}</p>
                                  <p className="truncate text-xs text-slate-400 mt-0.5">{item.blurb}</p>
                                </div>
                              </div>
                            </TableCell>

                            <TableCell className="py-4">
                              <span className="inline-flex items-center rounded-full border border-blue-500/30 bg-blue-500/15 px-3 py-1 font-mono text-xs font-medium text-blue-400">
                                {item.href}
                              </span>
                            </TableCell>

                            <TableCell className="py-4">
                              {enabled ? (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                                  <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-sm shadow-emerald-400/50" />
                                  Published
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                                  <span className="h-2 w-2 rounded-full bg-indigo-400/60" />
                                  Hidden
                                </span>
                              )}
                            </TableCell>

                            <TableCell className="pr-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-3">
                                {enabled && (
                                  <a
                                    href={item.href}
                                    target="_blank"
                                    rel="noreferrer"
                                    title={`Open ${item.label}`}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                                  >
                                    <ExternalLink className="h-4 w-4" />
                                  </a>
                                )}
                                <Switch
                                  checked={enabled}
                                  disabled={savingPages || pageVisibility === null}
                                  onCheckedChange={(next) => void togglePage(item.key, next)}
                                  aria-label={`${enabled ? "Unpublish" : "Publish"} the ${item.label} page`}
                                />
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 bg-[#0C121E]/40 px-6 py-3.5 text-xs text-slate-400">
                  <span>
                    Showing <strong className="text-slate-200">{filteredPageSwitches.length}</strong> of{" "}
                    <strong className="text-slate-200">{PAGE_SWITCHES.length}</strong> pages
                  </span>
                  <span>Changes apply immediately — hidden routes return 404.</span>
                </div>
              </div>

              {/* Workspace & Directory Configuration Split Grid */}
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Left Card: Directory Metadata & Contact */}
                <div className="rounded-2xl border border-slate-800/80 bg-[#111726]/90 overflow-hidden shadow-xl shadow-black/20">
                  <div className="border-b border-slate-800/80 bg-[#0C121E]/60 px-6 py-4">
                    <h3 className="text-sm font-bold text-white">Directory Metadata &amp; Support</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Public team page copy and destination address for all enquiry forms.
                    </p>
                  </div>
                  <div className="p-6 space-y-5">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                        Team Page Tagline
                      </label>
                      <Input
                        value={tagline}
                        onChange={(e) => setTagline(e.target.value)}
                        placeholder="e.g. The people behind the magic"
                        className="border-slate-700/80 bg-[#0B101B]/80 text-white placeholder:text-slate-500"
                      />
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        Displayed right under the team hero section title.
                      </p>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                        Team Page Description
                      </label>
                      <textarea
                        className="flex min-h-[100px] w-full rounded-xl border border-slate-700/80 bg-[#0B101B]/80 px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        rows={3}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="A small, senior team obsessed with craft. We sweat the details so you don't have to."
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                        Support Email
                      </label>
                      <Input
                        type="email"
                        value={supportEmail}
                        onChange={(e) => setSupportEmail(e.target.value)}
                        placeholder="support@kavisolutions.in"
                        className="border-slate-700/80 bg-[#0B101B]/80 text-white placeholder:text-slate-500"
                      />
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        Shown on public pages and used as the recipient for every enquiry form.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Right Card: Survey Opportunities Pipeline */}
                <div className="flex flex-col rounded-2xl border border-slate-800/80 bg-[#111726]/90 overflow-hidden shadow-xl shadow-black/20">
                  <div className="border-b border-slate-800/80 bg-[#0C121E]/60 px-6 py-4">
                    <h3 className="text-sm font-bold text-white">Survey Opportunities Pipeline</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Internal exploratory discussions tracked alongside survey operations.
                    </p>
                  </div>
                  <div className="flex-1 p-6 space-y-4">
                    <div>
                      <label className="mb-1.5 block text-xs font-semibold text-slate-200">
                        Opportunities List (<span className="font-mono text-indigo-400">Name | short note</span>)
                      </label>
                      <textarea
                        className="flex min-h-[160px] w-full rounded-xl border border-slate-700/80 bg-[#0B101B]/80 px-3 py-2.5 text-xs font-mono text-white placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        rows={6}
                        value={surveyOpportunities}
                        onChange={(e) => setSurveyOpportunities(e.target.value)}
                        placeholder={"IFMR | Research institution · exploratory\nGHMC | Greater Hyderabad Municipal Corporation"}
                      />
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        One entry per line. Shown as exploratory opportunities, never as confirmed clients.
                      </p>
                    </div>

                    {parseSurveyLeads(surveyOpportunities).length > 0 && (
                      <div className="space-y-2 border-t border-slate-800/80 pt-4">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Parsed Preview ({parseSurveyLeads(surveyOpportunities).length})
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {parseSurveyLeads(surveyOpportunities).slice(0, 6).map((item) => (
                            <span
                              key={`${item.name}-${item.note}`}
                              className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/30 bg-purple-500/15 px-3 py-1 text-xs font-medium text-purple-300"
                            >
                              {item.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-end gap-3 border-t border-slate-800/80 bg-[#0C121E]/40 px-6 py-4">
                    <Button
                      onClick={saveSettings}
                      className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold flex items-center gap-2 shadow-lg shadow-indigo-600/25"
                    >
                      <Save className="h-4 w-4" /> Save Changes
                    </Button>
                  </div>
                </div>
              </div>
            </div>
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
