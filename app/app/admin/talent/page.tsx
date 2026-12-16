"use client";

import { Users } from "lucide-react";

import { AdminShell } from "@/components/admin/shared";
import { TalentMarketplace } from "@/components/admin/talent/TalentMarketplace";
import { ADMIN_NAV_GROUPS } from "@/lib/admin-nav";

export default function TalentMarketplacePage() {
  return (
    <AdminShell
      title="Talent Marketplace"
      subtitle="Internal people pool, initiatives, allocations and explained matching"
      breadcrumb="Workspace > Talent marketplace"
      headerIcon={Users}
      groups={ADMIN_NAV_GROUPS}
      activeKey="talent"
      requiredPermission="workspace.team"
      liveHref="/"
    >
      <TalentMarketplace />
    </AdminShell>
  );
}
