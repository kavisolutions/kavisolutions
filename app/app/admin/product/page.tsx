import type { Metadata } from "next";

import { ServiceAdmin } from "@/components/admin/services/ServiceAdmin";

export const metadata: Metadata = {
  title: "Product Design Admin — Kavi Solutions",
  description: "Manage the Product Design service page." ,
};

export default function ProductDesignPage() {
  return <ServiceAdmin serviceKey="product" />;
}
