import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ServicePage } from "@/components/ServicePage";
import { isPageEnabled } from "@/lib/pages";
import { services } from "@/lib/services-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Web Development | Kavi Solutions",
  description:
    "Blazing-fast websites and web apps built with Next.js, React and TypeScript. SEO-first, mobile-responsive and production-ready.",
};

export default async function WebPage() {
  if (!(await isPageEnabled("web"))) notFound();

  return <ServicePage data={services.web} />;
}
