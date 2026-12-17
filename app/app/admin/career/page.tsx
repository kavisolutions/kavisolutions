import type { Metadata } from "next";

import { CareerAdminPanel } from "@/components/admin/career/CareerAdminPanel";

export const metadata: Metadata = {
  title: "Career & Hiring Admin — Kavi Solutions",
  description: "Manage Career jobs, candidates, assessments, interviews, and hiring reports.",
};

export default function CareerAdminPage() {
  return <CareerAdminPanel />;
}
