import type { Metadata } from "next";

import { ServiceAdmin } from "@/components/admin/services/ServiceAdmin";

export const metadata: Metadata = {
  title: "Digital Marketing Admin — Kavi Solutions",
  description: "Manage the Digital Marketing service page." ,
};

export default function DigitalMarketingPage() {
  return <ServiceAdmin serviceKey="marketing" />;
}
