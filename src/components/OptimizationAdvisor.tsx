import { Lightbulb, TrendingDown, Zap, ArrowRightLeft, Cpu, Sparkles, RotateCcw, Wand2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useActivity } from "@/hooks/use-activity";
import { generateSuggestions, seedDemoActivity, clearActivity, type Suggestion } from "@/lib/activity-store";

const ICONS: Record<Suggestion["icon"], React.ComponentType<{ className?: string }>> = {
  cost: TrendingDown,
  energy: Zap,
  switch: ArrowRightLeft,
  model: Cpu,
  tip: Lightbulb,
};

const IMPACT_TONE = {
  high: "bg-eco/15 text-eco border-eco/30",
  medium: "bg-ocean/15 text-ocean border-ocean/30",
  low: "bg-muted text-muted-foreground border-border",
} as const;

export function OptimizationAdvisor() {
  const events = useActivity();
  const suggestions = generateSuggestions(events);

  return (
    <section id="advisor" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mb-12 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-eco/10 px-3 py-1 text-xs font-semibold text-eco">
          <Sparkles className="h-3.5 w-3.5" /> Smart Advisor
        </div>
        <h2 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">Tailored optimization tips</h2>
        <p className="mt-3 text-muted-foreground">
          Based on your recent activity, here's how to cut cost and energy.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Button size="sm" variant="outline" className="rounded-full" onClick={() => seedDemoActivity()}>
            <Wand2 className="mr-1.5 h-3.5 w-3.5" /> Load demo activity
          </Button>
          <Button size="sm" variant="ghost" className="rounded-full" onClick={() => clearActivity()}>
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> Reset history
          </Button>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {suggestions.map((s, i) => {
          const Icon = ICONS[s.icon];
          return (
            <Card
              key={s.id}
              className="group relative overflow-hidden border-border/60 p-6 shadow-soft transition-all hover:-translate-y-1 hover:shadow-glow"
              style={{ animation: `fade-in-up 0.6s ease-out ${i * 90}ms both` }}
            >
              <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-primary opacity-10 transition-opacity group-hover:opacity-20" />
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-primary text-primary-foreground shadow-soft">
                  <Icon className="h-5 w-5" />
                </div>
                <Badge variant="outline" className={`rounded-full text-[10px] font-semibold uppercase ${IMPACT_TONE[s.impact]}`}>
                  {s.impact} impact
                </Badge>
              </div>
              <h3 className="mt-4 text-lg font-semibold leading-tight">{s.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{s.detail}</p>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
