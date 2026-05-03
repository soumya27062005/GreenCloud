import { useMemo, useState } from "react";
import { Zap, Lightbulb, Cpu, Cloud, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import {
  MODELS,
  PROVIDERS,
  estimateEnergy,
  estimateTokens,
  tipFor,
  type ModelId,
  type ProviderId,
  type EnergyEstimate,
} from "@/lib/ai-energy";
import { trackEnergy } from "@/lib/activity-store";

const LEVELS = {
  low:    { label: "Low",    emoji: "🟢", tone: "text-eco",     bar: "bg-eco",     ring: "ring-eco/40" },
  medium: { label: "Medium", emoji: "🟡", tone: "text-warning", bar: "bg-warning", ring: "ring-warning/40" },
  high:   { label: "High",   emoji: "🔴", tone: "text-danger",  bar: "bg-danger",  ring: "ring-danger/40" },
} as const;

export function EnergyAnalyzer() {
  const [text, setText] = useState("");
  const [modelId, setModelId] = useState<ModelId>("gpt-4o");
  const [providerId, setProviderId] = useState<ProviderId>("openai");
  const [outputLen, setOutputLen] = useState<number[]>([300]);
  const [analyzed, setAnalyzed] = useState<EnergyEstimate | null>(null);

  const liveTokens = useMemo(() => estimateTokens(text), [text]);
  const model = MODELS.find((m) => m.id === modelId)!;

  const analyze = () => {
    setAnalyzed(estimateEnergy(text, modelId, providerId, outputLen[0]));
    trackEnergy({ prompt: text, modelId, providerId, outputTokens: outputLen[0] });
  };

  const meta = analyzed ? LEVELS[analyzed.level] : LEVELS.low;
  // Scale bar against 15 Wh ceiling (heavy frontier prompt).
  const pct = analyzed ? Math.min(100, (analyzed.energyWh / 15) * 100) : 0;

  return (
    <section id="energy" className="bg-muted/40 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-ocean/10 px-3 py-1 text-xs font-semibold text-ocean">
            <Zap className="h-3.5 w-3.5" /> AI Energy Analyzer
          </div>
          <h2 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">Measure your prompt's footprint</h2>
          <p className="mt-3 text-muted-foreground">Pick a model and provider to estimate energy and CO₂ for your prompt.</p>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <Card className="p-6 sm:p-8 shadow-soft border-border/60">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 flex items-center gap-1.5 text-sm font-medium">
                  <Cpu className="h-4 w-4 text-ocean" /> Model
                </label>
                <Select value={modelId} onValueChange={(v) => setModelId(v as ModelId)}>
                  <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {MODELS.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.label} · {m.whPer1kTokens} Wh/1k
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-2 flex items-center gap-1.5 text-sm font-medium">
                  <Cloud className="h-4 w-4 text-eco" /> Provider
                </label>
                <Select value={providerId} onValueChange={(v) => setProviderId(v as ProviderId)}>
                  <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(PROVIDERS).map(([id, p]) => (
                      <SelectItem key={id} value={id}>
                        {p.label} · {p.gridGCO2PerKwh} gCO₂/kWh
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <label className="mb-2 mt-5 block text-sm font-medium">Your AI prompt</label>
            <Textarea
              placeholder="Enter your AI prompt here..."
              value={text}
              onChange={(e) => setText(e.target.value)}
              className="min-h-[160px] rounded-xl resize-none"
            />
            <div className="mt-2 text-xs text-muted-foreground">~{liveTokens} input tokens</div>

            <div className="mt-5">
              <div className="mb-2 flex justify-between text-sm font-medium">
                <span>Expected reply length</span>
                <span className="text-muted-foreground tabular-nums">{outputLen[0]} tokens</span>
              </div>
              <Slider value={outputLen} onValueChange={setOutputLen} min={50} max={2000} step={50} />
            </div>

            <Button
              onClick={analyze}
              disabled={!text.trim()}
              size="lg"
              className="mt-6 w-full rounded-xl bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-95"
            >
              Analyze Energy
            </Button>
          </Card>

          <Card className={`p-6 sm:p-8 shadow-soft border-border/60 transition-all ${analyzed ? `ring-4 ${meta.ring} animate-pulse-soft` : ""}`}>
            {analyzed ? (
              <div className="flex h-full flex-col animate-slide-up">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-sm text-muted-foreground">Energy Level</div>
                    <div className={`text-4xl font-bold ${meta.tone}`}>{meta.emoji} {LEVELS[analyzed.level].label}</div>
                    <div className="mt-1 text-xs text-muted-foreground">{model.label} · {PROVIDERS[providerId].label}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm text-muted-foreground">Energy</div>
                    <div className="text-3xl font-bold tabular-nums">{analyzed.energyWh}<span className="ml-1 text-base font-medium text-muted-foreground">Wh</span></div>
                    <div className="mt-1 inline-flex items-center gap-1 text-xs text-eco">
                      <Leaf className="h-3 w-3" /> {analyzed.co2Grams} g CO₂e
                    </div>
                  </div>
                </div>

                <div className="mt-6">
                  <div className="mb-2 flex justify-between text-xs text-muted-foreground">
                    <span>Footprint vs heavy frontier prompt</span>
                    <span>{Math.round(pct)}%</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-muted">
                    <div className={`h-full ${meta.bar} transition-all duration-700 ease-out`} style={{ width: `${pct}%` }} />
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-3 gap-3">
                  <Stat label="Input" value={`${analyzed.inputTokens}`} sub="tokens" />
                  <Stat label="Output" value={`${analyzed.outputTokens}`} sub="tokens" />
                  <Stat label="Total" value={`${analyzed.totalTokens}`} sub="tokens" />
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  <Stat label="📱 Phone" value={analyzed.equivalents.phoneCharges.toString()} sub="charges" />
                  <Stat label="💡 LED" value={analyzed.equivalents.ledMinutes.toString()} sub="minutes" />
                  <Stat label="🔎 Search" value={analyzed.equivalents.googleSearches.toString()} sub="queries" />
                </div>

                <div className="mt-5 flex items-start gap-3 rounded-xl bg-muted/60 p-4">
                  <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
                  <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground">Tip:</span> {tipFor(analyzed.level, model)}</p>
                </div>
              </div>
            ) : (
              <div className="flex h-full min-h-[260px] flex-col items-center justify-center text-center text-muted-foreground">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
                  <Zap className="h-7 w-7 text-ocean" />
                </div>
                <p className="mt-4 text-sm">Pick a model, type a prompt, and click <span className="font-semibold text-foreground">Analyze Energy</span>.</p>
              </div>
            )}
          </Card>
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border border-border/60 bg-background/60 p-3 text-center">
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-lg font-bold tabular-nums">{value}</div>
      <div className="text-[11px] text-muted-foreground">{sub}</div>
    </div>
  );
}
