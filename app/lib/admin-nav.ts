import {
  Award,
  BarChart3,
  BookOpen,
  BrainCircuit,
  BriefcaseBusiness,
  Building2,
  FolderKanban,
  Globe,
  GraduationCap,
  Inbox,
  Landmark,
  Layers3,
  Megaphone,
  PenTool,
  Settings2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sprout,
  Users,
  Wallet,
} from "lucide-react";

import type { AdminNavGroup } from "@/components/admin/shared/AdminShell";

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

/* Every public service plus the admin screens that back them. Services with no
   admin screen open their live page in a new tab (`external: true`). */
export const ADMIN_SERVICES_GROUP: AdminNavGroup = {
  label: "Services",
  items: [
    {
      key: "service-web",
      label: "Web Development",
      icon: Globe,
      href: "/web",
      external: true,
    },
    {
      key: "service-mobile",
      label: "Mobile Development",
      icon: Smartphone,
      href: "/mobile",
      external: true,
    },
    {
      key: "service-product",
      label: "Product Design",
      icon: PenTool,
      href: "/product",
      external: true,
    },
    {
      key: "service-marketing",
      label: "Digital Marketing",
      icon: Megaphone,
      href: "/marketing",
      external: true,
    },
    {
      key: "service-ai",
      label: "AI & Blockchain",
      icon: BrainCircuit,
      href: "/ai-blockchain",
      external: true,
    },
    {
      key: "service-financial",
      label: "Financial Services",
      icon: Wallet,
      href: "/financial",
      external: true,
    },
    {
      key: "service-government",
      label: "Government Technology",
      icon: Landmark,
      href: "/government",
      external: true,
    },
    {
      key: "service-farms",
      label: "Kavi Farms",
      icon: Sprout,
      href: "/farms",
      external: true,
    },
    { key: "survey", label: "Survey & Research", icon: BarChart3, href: "/admin/survey" },
    { key: "fellowship", label: "Fellowship programme", icon: GraduationCap, href: "/admin/fellowship" },
    { key: "gurukulam", label: "Gurukulam", icon: BookOpen, href: "/admin/programme" },
    {
      key: "programme",
      label: "Programme operations",
      icon: Building2,
      href: "/admin/programme",
    },
    { key: "leads", label: "Lead inbox", icon: Inbox, href: "/admin/leads" },
    { key: "social", label: "Social agent", icon: Sparkles, href: "/admin?section=social" },
  ],
};

export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  ADMIN_WORKSPACE_GROUP,
  ADMIN_SERVICES_GROUP,
];
