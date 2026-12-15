import type { Metadata } from "next";

import { ServiceAdmin } from "@/components/admin/services/ServiceAdmin";

export const metadata: Metadata = {
  title: "Web Development Admin — Kavi Solutions",
  description: "Manage the Web Development service page." ,
};

export default function WebDevelopmentPage() {
  return <ServiceAdmin serviceKey="web" />;
}
