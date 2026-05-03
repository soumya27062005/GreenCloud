import { Cloud, DollarSign, Zap, Leaf, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Hero() {
  return (
    <section id="top" className="relative overflow-hidden bg-gradient-hero">
      {/* Floating icons */}
      <div className="pointer-events-none absolute inset-0">
        <Cloud className="absolute left-[8%] top-[18%] h-14 w-14 text-ocean/40 animate-float" />
        <Zap className="absolute right-[12%] top-[24%] h-10 w-10 text-warning/70 animate-float-slow" />
        <DollarSign className="absolute left-[18%] bottom-[20%] h-12 w-12 text-eco/60 animate-float-slow" />
        <Leaf className="absolute right-[8%] bottom-[24%] h-12 w-12 text-eco/50 animate-float" />
        <Cloud className="absolute right-[30%] top-[10%] h-8 w-8 text-ocean/30 animate-float-slow" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 sm:py-32 lg:px-8 lg:py-40">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/60 px-4 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur animate-fade-in">
          <Sparkles className="h-3.5 w-3.5 text-eco" />
          Smart Cost & Energy Analyzer
        </div>

        <h1 className="mt-6 text-5xl font-bold tracking-tight sm:text-6xl lg:text-7xl animate-fade-in-up">
          Save Money. <span className="text-gradient-primary">Save Energy.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground sm:text-xl animate-fade-in-up" style={{ animationDelay: "120ms" }}>
          Analyze cloud costs and AI energy usage in seconds — across AWS, Azure, and GCP.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3 animate-fade-in-up" style={{ animationDelay: "240ms" }}>
          <Button asChild size="lg" className="rounded-full bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-95">
            <a href="#calculator">Calculate Cost</a>
          </Button>
          <Button asChild variant="outline" size="lg" className="rounded-full">
            <a href="#energy">Analyze AI Energy</a>
          </Button>
        </div>

        <div className="mt-16 grid grid-cols-3 gap-4 sm:gap-8 max-w-2xl mx-auto animate-fade-in-up" style={{ animationDelay: "360ms" }}>
          {[
            { v: "3", l: "Clouds" },
            { v: "<1s", l: "Calc time" },
            { v: "100%", l: "Eco insights" },
          ].map((s) => (
            <div key={s.l} className="rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur">
              <div className="text-2xl font-bold text-gradient-primary sm:text-3xl">{s.v}</div>
              <div className="mt-1 text-xs text-muted-foreground sm:text-sm">{s.l}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
