import type { Metadata } from "next";
import { MarketingLanding } from "@/components/marketing-landing";

export const metadata: Metadata = {
  title: "MINT Analytics — clareza para cuidar do seu dinheiro",
  description:
    "Organize entradas, saídas e recorrências. Entenda para onde seu dinheiro vai e acompanhe seu mês com mais clareza.",
  applicationName: "MINT Analytics",
};

export default function Home() {
  return <MarketingLanding />;
}
