import type { Metadata } from "next";

import { ServiceAdmin } from "@/components/admin/services/ServiceAdmin";

export const metadata: Metadata = {
  title: "Government Technology Admin — Kavi Solutions",
  description: "Manage the Government Technology service page." ,
};

export default function GovernmentTechnologyPage() {
  return <ServiceAdmin serviceKey="government" />;
}
