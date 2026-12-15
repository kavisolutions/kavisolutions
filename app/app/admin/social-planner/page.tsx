"use client";

import { CalendarDays } from "lucide-react";

import { AdminShell } from "@/components/admin/shared";
import { SocialPlannerPanel } from "@/components/admin/social-planner/SocialPlannerPanel";
import { ADMIN_NAV_GROUPS } from "@/lib/admin-nav";

export default function SocialPlannerPage() {
  return (
    <AdminShell
      title="Social Planner"
      subtitle="Calendar, topic series, festival posts and two-bot approval routing"
      breadcrumb="Workspace > Social planner"
      headerIcon={CalendarDays}
      groups={ADMIN_NAV_GROUPS}
      activeKey="social-planner"
      requiredPermission="workspace.social"
      liveHref="/"
    >
      <SocialPlannerPanel />
    </AdminShell>
  );
}
