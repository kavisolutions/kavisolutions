import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ServicePage } from "@/components/ServicePage";
import { isPageEnabled } from "@/lib/pages";
import { services } from "@/lib/services-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "AI & Blockchain Development | Kavi Solutions",
  description:
    "Two separate practices: AI integration, agentic workflows, RAG and vector search; and blockchain smart contracts, public/private/consortium chains, Hedera, tokenomics and DeFi.",
};

export default async function AiBlockchainPage() {
  if (!(await isPageEnabled("aiBlockchain"))) notFound();

  return <ServicePage data={services["ai-blockchain"]} />;
}
