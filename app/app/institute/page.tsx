import type { Metadata } from "next";
import { notFound } from "next/navigation";

import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { InstitutePage } from "@/components/InstitutePage";
import { isPageEnabled } from "@/lib/pages";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Kavi Institute — Education, Career & Employment Support | Kavi Solutions",
    description:
      "Kavi Institute supports students and job seekers from education to employment with education and career guidance, career planning, skill development and job assistance.",
  };
}

export default async function InstituteRoute() {
  if (!(await isPageEnabled("institute"))) notFound();

  return (
    <div className="min-h-screen bg-ink font-sans text-[#F7F9FC] flex flex-col justify-between">
      <Navbar />
      <div className="flex-grow pt-20">
        <InstitutePage />
      </div>
      <Footer />
    </div>
  );
}
