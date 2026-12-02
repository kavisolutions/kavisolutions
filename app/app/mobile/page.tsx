import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ServicePage } from "@/components/ServicePage";
import { isPageEnabled } from "@/lib/pages";
import { services } from "@/lib/services-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mobile Development | Kavi Solutions",
  description:
    "Native-feel iOS and Android apps with React Native and Flutter. Push, offline-first, payments and App Store launch support.",
};

export default async function MobilePage() {
  if (!(await isPageEnabled("mobile"))) notFound();

  return <ServicePage data={services.mobile} />;
}
