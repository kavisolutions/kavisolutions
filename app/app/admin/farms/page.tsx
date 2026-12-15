import type { Metadata } from "next";

import { ServiceAdmin } from "@/components/admin/services/ServiceAdmin";

export const metadata: Metadata = {
  title: "Kavi Farms Admin — Kavi Solutions",
  description: "Manage the Kavi Farms service page." ,
};

export default function KaviFarmsPage() {
  return <ServiceAdmin serviceKey="farms" />;
}
