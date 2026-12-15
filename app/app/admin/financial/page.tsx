import type { Metadata } from "next";

import { ServiceAdmin } from "@/components/admin/services/ServiceAdmin";

export const metadata: Metadata = {
  title: "Financial Services Admin — Kavi Solutions",
  description: "Manage the Financial Services service page." ,
};

export default function FinancialServicesPage() {
  return <ServiceAdmin serviceKey="financial" />;
}
