import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ServicePage } from "@/components/ServicePage";
import { isPageEnabled } from "@/lib/pages";
import { services } from "@/lib/services-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Digital Marketing | Kavi Solutions",
  description:
    "Data-driven SEO, paid ads, content and social campaigns that grow your audience and compound revenue.",
};

export default async function MarketingPage() {
  if (!(await isPageEnabled("marketing"))) notFound();

  return <ServicePage data={services.marketing} />;
}