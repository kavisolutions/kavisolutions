import {
  AlertOctagon,
  Award,
  BarChart3,
  BookOpen,
  BrainCircuit,
  BriefcaseBusiness,
  Building2,
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  FolderKanban,
  Globe,
  GraduationCap,
  HandCoins,
  HeartHandshake,
  Headset,
  Image as ImageIcon,
  Inbox,
  KeyRound,
  IndianRupee,
  Landmark,
  Layers3,
  LayoutDashboard,
  Mail,
  Megaphone,
  MessageSquareText,
  PenTool,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sprout,
  Trophy,
  UserCheck,
  UserCog,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";

import type { AdminNavGroup } from "@/components/admin/shared/AdminShell";
import { LEAD_SERVICES, LEAD_SERVICE_LABELS, type LeadService } from "@/lib/leads";

/* Shared admin navigation so every admin route shows the same workspace and
   service inventory. Keep keys stable: `activeKey` in each page matches them. */

export const ADMIN_WORKSPACE_GROUP: AdminNavGroup = {
  label: "Workspace",
  items: [
    { key: "access", label: "Access roles", icon: KeyRound, href: "/admin/access", permission: "access.roles.manage" },
    { key: "admins", label: "Administrators", icon: ShieldCheck, href: "/admin?section=admins", permission: "access.admins.manage" },
    { key: "users", label: "Users", icon: UserCog, href: "/admin/users", permission: "access.users.manage" },
    { key: "teams", label: "Teams", icon: Layers3, href: "/admin?section=teams", permission: "workspace.teams" },
    { key: "team", label: "Team members", icon: Users, href: "/admin?section=team", permission: "workspace.team" },
    { key: "talent", label: "Talent marketplace", icon: Users, href: "/admin/talent", permission: "workspace.team" },
    { key: "roles", label: "Job titles", icon: BriefcaseBusiness, href: "/admin?section=roles", permission: "workspace.role_titles" },
    { key: "social", label: "Social agent", icon: Sparkles, href: "/admin?section=social", permission: "workspace.social" },
    { key: "social-planner", label: "Social planner", icon: CalendarDays, href: "/admin/social-planner", permission: "workspace.social" },
    { key: "settings", label: "Settings", icon: Settings2, href: "/admin?section=settings", permission: "workspace.settings" },
  ],
};

/* Every service opens an admin screen. Services without their own data screen
   open Settings → Live pages, where their public route is published/hidden. */
export const ADMIN_SERVICES_GROUP: AdminNavGroup = {
  label: "Services",
  items: [
    {
      key: "service-admin",
      label: "Admin management",
      icon: Settings2,
      href: "/admin",
      permission: "admin.portal",
    },
    {
      key: "service-web",
      label: "Web Development",
      icon: Globe,
      href: "/admin/web",
      permission: "service.web",
    },
    {
      key: "service-mobile",
      label: "Mobile Development",
      icon: Smartphone,
      href: "/admin/mobile",
      permission: "service.mobile",
    },
    {
      key: "service-product",
      label: "Product Design",
      icon: PenTool,
      href: "/admin/product",
      permission: "service.product",
    },
    {
      key: "service-marketing",
      label: "Digital Marketing",
      icon: Megaphone,
      href: "/admin/marketing",
      permission: "service.marketing",
    },
    {
      key: "service-ai",
      label: "AI & Blockchain",
      icon: BrainCircuit,
      href: "/admin/ai-blockchain",
      permission: "service.ai_blockchain",
    },
    {
      key: "service-financial",
      label: "Financial Services",
      icon: Wallet,
      href: "/admin/financial",
      permission: "service.financial",
    },
    {
      key: "service-government",
      label: "Government Technology",
      icon: Landmark,
      href: "/admin/government",
      permission: "service.government",
    },
    {
      key: "service-farms",
      label: "Kavi Farms",
      icon: Sprout,
      href: "/admin/farms",
      permission: "service.farms",
    },
    { key: "service-survey", label: "Survey & Research", icon: BarChart3, href: "/admin/survey", permission: "service.survey" },
    { key: "service-fellowship", label: "Fellowship programme", icon: GraduationCap, href: "/admin/fellowship", permission: "service.fellowship" },
    { key: "service-career", label: "Career & hiring", icon: BriefcaseBusiness, href: "/admin/career", permission: "service.career" },
    { key: "service-gurukulam", label: "Programme operations", icon: Building2, href: "/admin/programme", permission: "workspace.programme" },
  ],
};

const LEAD_SERVICE_ICONS: Record<LeadService, typeof BarChart3> = {
  survey: BarChart3,
  fellow: GraduationCap,
  financial: Wallet,
  government: Landmark,
  farms: Sprout,
  gurukulam: BookOpen,
  csr: HeartHandshake,
  institute: GraduationCap,
  contact: Mail,
};

export const FELLOWSHIP_WORKSPACE_GROUP: AdminNavGroup = {
  label: "Workspace",
  items: [
    { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { key: "applications", label: "Applications", icon: ClipboardList },
    { key: "reviews", label: "Reviews", icon: ClipboardCheck },
    { key: "interviews", label: "Interviews", icon: CalendarClock },
    { key: "mentors", label: "Mentors", icon: UserRound },
    { key: "fellowship", label: "Fellowship", icon: UserCheck },
    { key: "onboarding", label: "Onboarding", icon: UserCheck },
    { key: "alumni", label: "Alumni", icon: GraduationCap },
    { key: "cases", label: "Cases", icon: AlertOctagon },
    { key: "projects", label: "Projects", icon: FolderKanban },
    { key: "certificates", label: "Certificates", icon: Award },
    { key: "lead-inbox", label: "Lead inbox", icon: Inbox },
  ],
};

export const PROGRAMME_WORKSPACE_GROUP: AdminNavGroup = {
  label: "Workspace",
  items: [
    { key: "overview", label: "Overview", icon: LayoutDashboard },
    { key: "colleges", label: "Colleges", icon: GraduationCap },
    { key: "sessions", label: "Sessions", icon: CalendarDays },
    { key: "questions", label: "Field FAQs", icon: MessageSquareText },
    { key: "content", label: "Content", icon: ImageIcon },
    { key: "inquiries", label: "Care queue", icon: Headset },
    { key: "fees", label: "Fees", icon: IndianRupee },
    { key: "stipends", label: "Payroll", icon: Wallet },
    { key: "clients", label: "Client work", icon: BriefcaseBusiness },
    { key: "placements", label: "Placements", icon: Trophy },
    { key: "donations", label: "Donations", icon: HandCoins },
    { key: "gurukulam", label: "Gurukulam", icon: Sprout },
    { key: "projects", label: "Projects", icon: FolderKanban },
    { key: "certificates", label: "Certificates", icon: Award },
    { key: "lead-inbox", label: "Lead inbox", icon: Inbox },
  ],
};

export const LEADS_WORKSPACE_GROUP: AdminNavGroup = {
  label: "Workspace",
  items: [
    { key: "all", label: "All leads", icon: LayoutDashboard },
    ...LEAD_SERVICES.map((key) => ({
      key,
      label: LEAD_SERVICE_LABELS[key],
      icon: LEAD_SERVICE_ICONS[key],
    })),
  ],
};

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  ADMIN_WORKSPACE_GROUP,
  ADMIN_SERVICES_GROUP,
];
