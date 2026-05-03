import { useEffect, useMemo, useState } from "react";
import { Award, Leaf, TreeDeciduous, Sprout } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useActivity } from "@/hooks/use-activity";
import { sustainabilityScore } from "@/lib/activity-store";

export function SustainabilityScore() {
  const events = useActivity();
  const data = useMemo(() => sustainabilityScore(events), [events]);
  const [animated, setAnimated] = useState(0);
  const [showBadge, setShowBadge] = useState(false);

  useEffect(() => {
    setAnimated(0);
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 1200);
      setAnimated(Math.round(easeOutCubic(p) * data.score));
      if (p < 1) raf = requestAnimationFrame(tick);
      else setShowBadge(true);
    };
    setShowBadge(false);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [data.score]);

  // SVG circle math.
  const r = 86;
  const c = 2 * Math.PI * r;
  const dash = c * (animated / 100);

  const BadgeIcon =
    data.badge.label === "Sustainability Pro" ? TreeDeciduous :
    data.badge.label === "Green User" ? Leaf : Sprout;

  return (
    <section id="score" className="bg-muted/40 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-eco/10 px-3 py-1 text-xs font-semibold text-eco">
            <Award className="h-3.5 w-3.5" /> Sustainability Score
          </div>
          <h2 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">How green are you?</h2>
          <p className="mt-3 text-muted-foreground">Your eco rating, based on usage patterns over the last 30 days.</p>
        </div>

        <div className="grid gap-8 lg:grid-cols-5">
          <Card className="lg:col-span-2 flex flex-col items-center border-border/60 p-8 shadow-soft">
            <div className="relative h-48 w-48">
              <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
                <circle cx="100" cy="100" r={r} fill="none" stroke="var(--color-muted)" strokeWidth="14" />
                <circle
                  cx="100" cy="100" r={r} fill="none"
                  stroke="url(#scoreGrad)" strokeWidth="14" strokeLinecap="round"
                  strokeDasharray={`${dash} ${c}`}
                  style={{ transition: "stroke-dasharray 0.1s linear" }}
                />
                <defs>
                  <linearGradient id="scoreGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="var(--color-eco)" />
                    <stop offset="100%" stopColor="var(--color-ocean)" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="text-5xl font-bold tabular-nums text-gradient-primary">{animated}</div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">/ 100</div>
              </div>
            </div>

            <div
              className={`mt-6 flex items-center gap-2 rounded-full bg-gradient-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-glow transition-all ${
                showBadge ? "scale-100 opacity-100" : "scale-90 opacity-0"
              }`}
              style={{ transitionDuration: "500ms" }}
            >
              <BadgeIcon className="h-4 w-4" />
              {data.badge.emoji} {data.badge.label}
            </div>
          </Card>

          <Card className="lg:col-span-3 border-border/60 p-6 sm:p-8 shadow-soft">
            <h3 className="mb-5 font-semibold">Score breakdown</h3>
            <div className="space-y-5">
              {data.breakdown.map((b, i) => {
                const pct = (b.value / b.max) * 100;
                return (
                  <div key={b.label} style={{ animation: `fade-in-up 0.5s ease-out ${i * 100}ms both` }}>
                    <div className="mb-1.5 flex justify-between text-sm">
                      <span className="font-medium">{b.label}</span>
                      <span className="tabular-nums text-muted-foreground">{b.value} / {b.max}</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-gradient-primary transition-all duration-1000 ease-out"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-6 rounded-xl bg-muted/60 p-4 text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">Pro tip:</span>{" "}
              Mixing efficient (small) models for routine work and frontier models only when needed is the fastest way to climb the score.
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}
