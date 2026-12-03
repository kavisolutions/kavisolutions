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
  Headset,
  Image as ImageIcon,
  Inbox,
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
    { key: "team", label: "Team members", icon: Users, href: "/admin?section=team" },
    { key: "roles", label: "Roles", icon: BriefcaseBusiness, href: "/admin?section=roles" },
    { key: "teams", label: "Teams", icon: Layers3, href: "/admin?section=teams" },
    { key: "projects", label: "Projects", icon: FolderKanban, href: "/admin?section=projects" },
    { key: "certificates", label: "Certificates", icon: Award, href: "/admin?section=certificates" },
    { key: "admins", label: "Administrators", icon: ShieldCheck, href: "/admin?section=admins" },
    { key: "settings", label: "Settings", icon: Settings2, href: "/admin?section=settings" },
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
    },
    {
      key: "service-web",
      label: "Web Development",
      icon: Globe,
      href: "/admin/web",
    },
    {
      key: "service-mobile",
      label: "Mobile Development",
      icon: Smartphone,
      href: "/admin/mobile",
    },
    {
      key: "service-product",
      label: "Product Design",
      icon: PenTool,
      href: "/admin/product",
    },
    {
      key: "service-marketing",
      label: "Digital Marketing",
      icon: Megaphone,
      href: "/admin/marketing",
    },
    {
      key: "service-ai",
      label: "AI & Blockchain",
      icon: BrainCircuit,
      href: "/admin/ai-blockchain",
    },
    {
      key: "service-financial",
      label: "Financial Services",
      icon: Wallet,
      href: "/admin/financial",
    },
    {
      key: "service-government",
      label: "Government Technology",
      icon: Landmark,
      href: "/admin/government",
    },
    {
      key: "service-farms",
      label: "Kavi Farms",
      icon: Sprout,
      href: "/admin/farms",
    },
    { key: "service-survey", label: "Survey & Research", icon: BarChart3, href: "/admin/survey" },
    { key: "service-fellowship", label: "Fellowship programme", icon: GraduationCap, href: "/admin/fellowship" },
    { key: "service-gurukulam", label: "Gurukulam", icon: BookOpen, href: "/admin/programme" },
    {
      key: "service-programme",
      label: "Programme operations",
      icon: Building2,
      href: "/admin/programme",
    },
    { key: "service-leads", label: "Lead inbox", icon: Inbox, href: "/admin/leads" },
    { key: "service-social", label: "Social agent", icon: Sparkles, href: "/admin?section=social" },
  ],
};

const LEAD_SERVICE_ICONS: Record<LeadService, typeof BarChart3> = {
  survey: BarChart3,
  fellow: GraduationCap,
  financial: Wallet,
  government: Landmark,
  farms: Sprout,
  gurukulam: BookOpen,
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
