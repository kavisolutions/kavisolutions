import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ServicePage } from "@/components/ServicePage";
import { isPageEnabled } from "@/lib/pages";
import { services } from "@/lib/services-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Digital Products | Kavi Solutions",
  description:
    "From idea to launch — product strategy, UX/UI design, design systems and MVP sprints that ship products people adopt.",
};

export default async function ProductPage() {
  if (!(await isPageEnabled("product"))) notFound();

  return <ServicePage data={services.product} />;
}