import type { Metadata } from "next";
import { notFound } from "next/navigation";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { CsrPage } from "@/components/CsrPage";
import { isPageEnabled } from "@/lib/pages";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "CSR Wing | Kavi Solutions",
    description:
      "Kavi Solutions CSR wing — partner with NGOs, fund social-impact ideas, and help existing work grow through marketing, content, technology and research.",
  };
}

export default async function CsrRoute() {
  if (!(await isPageEnabled("csr"))) notFound();

  return (
    <div className="min-h-screen bg-ink font-sans text-[#F7F9FC] flex flex-col justify-between">
      <Navbar />
      <div className="flex-grow pt-20">
        <CsrPage />
      </div>
      <Footer />
    </div>
  );
}
