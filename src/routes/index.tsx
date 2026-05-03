import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";
import { Hero } from "@/components/Hero";
import { CostCalculator } from "@/components/CostCalculator";
import { EnergyAnalyzer } from "@/components/EnergyAnalyzer";
import { OptimizationAdvisor } from "@/components/OptimizationAdvisor";
import { UsageHistory } from "@/components/UsageHistory";
import { ScenarioSimulator } from "@/components/ScenarioSimulator";
import { SustainabilityScore } from "@/components/SustainabilityScore";
import { CloudCompare } from "@/components/CloudCompare";
import { RealLifeExample } from "@/components/RealLifeExample";
import { ReportGenerator } from "@/components/ReportGenerator";
import { SiteFooter } from "@/components/SiteFooter";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "GreenCloud — Smart Cloud Cost & AI Energy Analyzer" },
      { name: "description", content: "Calculate cloud costs, analyze AI energy use, get smart optimization tips, and track your sustainability score." },
      { property: "og:title", content: "GreenCloud — Smart Cloud Cost & AI Energy Analyzer" },
      { property: "og:description", content: "Save money and energy. Get AI-powered tips, what-if simulations, and a sustainability score." },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main>
        <Hero />
        <CostCalculator />
        <EnergyAnalyzer />
        <OptimizationAdvisor />
        <UsageHistory />
        <ScenarioSimulator />
        <SustainabilityScore />
        <CloudCompare />
        <RealLifeExample />
        <ReportGenerator />
      </main>
      <SiteFooter />
    </div>
  );
}
