import type { Metadata } from "next";

import { ServiceAdmin } from "@/components/admin/services/ServiceAdmin";

export const metadata: Metadata = {
  title: "Mobile Development Admin — Kavi Solutions",
  description: "Manage the Mobile Development service page." ,
};

export default function MobileDevelopmentPage() {
  return <ServiceAdmin serviceKey="mobile" />;
}
