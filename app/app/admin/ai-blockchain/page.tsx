import type { Metadata } from "next";

import { ServiceAdmin } from "@/components/admin/services/ServiceAdmin";

export const metadata: Metadata = {
  title: "AI & Blockchain Admin — Kavi Solutions",
  description: "Manage the AI & Blockchain service page." ,
};

export default function AIBlockchainPage() {
  return <ServiceAdmin serviceKey="ai-blockchain" />;
}
