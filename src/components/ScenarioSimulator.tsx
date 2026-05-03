import { useMemo, useState, useEffect } from "react";
import { Sliders, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { calculateCost, PRICING, type Provider } from "@/lib/cloud-pricing";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useCountUp } from "@/hooks/use-count-up";

const FALLBACK_RATE = 83;

type Knob = { key: "traffic" | "storage" | "compute"; label: string; emoji: string };

const KNOBS: Knob[] = [
  { key: "traffic", label: "Traffic", emoji: "🌐" },
  { key: "storage", label: "Storage", emoji: "💾" },
  { key: "compute", label: "Compute", emoji: "⚙️" },
];

const BASE = { storage: 500, compute: 200, transfer: 100 };

function energyOf(compute: number, transfer: number) {
  return +(compute * 0.45 + transfer * 0.05).toFixed(1);
}

export function ScenarioSimulator() {
  const [provider, setProvider] = useState<Provider>("aws");
  const [traffic, setTraffic] = useState<number[]>([100]);
  const [storage, setStorage] = useState<number[]>([100]);
  const [compute, setCompute] = useState<number[]>([100]);
  const [usdToInr, setUsdToInr] = useState(FALLBACK_RATE);

  // ✅ Fetch live rate
  useEffect(() => {
    async function fetchRate() {
      try {
        const res = await fetch("https://api.exchangerate-api.com/v4/latest/USD");
        const data = await res.json();
        if (data?.rates?.INR) {
          setUsdToInr(data.rates.INR);
        }
      } catch {
        console.warn("Using fallback INR rate");
      }
    }
    fetchRate();
  }, []);

  const factors = {
    traffic: traffic[0] / 100,
    storage: storage[0] / 100,
    compute: compute[0] / 100,
  };

  const baseline = useMemo(() => {
    const usdCost = calculateCost(provider, BASE.storage, BASE.compute, BASE.transfer).total;
    return {
      cost: usdCost * usdToInr,
      energy: energyOf(BASE.compute, BASE.transfer),
    };
  }, [provider, usdToInr]);

  const projected = useMemo(() => {
    const newTransfer = BASE.transfer * factors.traffic;
    const newStorage = BASE.storage * factors.storage;
    const newCompute = BASE.compute * factors.compute * (0.5 + 0.5 * factors.traffic);

    const usdCost = calculateCost(provider, newStorage, newCompute, newTransfer).total;

    return {
      cost: usdCost * usdToInr,
      energy: energyOf(newCompute, newTransfer),
    };
  }, [factors, provider, usdToInr]);

  const costDelta = projected.cost - baseline.cost;
  const energyDelta = projected.energy - baseline.energy;

  const animatedCost = useCountUp(projected.cost);
  const animatedEnergy = useCountUp(projected.energy);

  const presets = [
    { label: "Black Friday", t: 300, s: 110, c: 220 },
    { label: "Off-season", t: 50, s: 90, c: 70 },
    { label: "Data growth", t: 120, s: 200, c: 140 },
  ];

  const knobsState = {
    traffic: [traffic, setTraffic],
    storage: [storage, setStorage],
    compute: [compute, setCompute],
  } as const;

  return (
    <section id="simulator" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mb-12 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-ocean/10 px-3 py-1 text-xs font-semibold text-ocean">
          <Sliders className="h-3.5 w-3.5" /> What-if Analysis
        </div>
        <h2 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
          Scenario simulator
        </h2>
        <p className="mt-3 text-muted-foreground">
          Drag the sliders to model future load — see cost and energy update live.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        <Card className="lg:col-span-3 border-border/60 p-6 sm:p-8 shadow-soft">
          <div className="mb-5 flex items-center justify-between">
            <div className="text-sm font-semibold">Adjust the dials</div>
            <Select value={provider} onValueChange={(v) => setProvider(v as Provider)}>
              <SelectTrigger className="h-9 w-32 rounded-xl text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="aws">AWS</SelectItem>
                <SelectItem value="azure">Azure</SelectItem>
                <SelectItem value="gcp">GCP</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-6">
            {KNOBS.map((k) => {
              const [val, setVal] = knobsState[k.key];
              return (
                <div key={k.key}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="font-medium">
                      <span className="mr-1.5">{k.emoji}</span>
                      {k.label}
                    </span>
                    <span className="font-semibold text-eco">{val[0]}%</span>
                  </div>
                  <Slider value={val} onValueChange={setVal} min={10} max={400} step={10} />
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-2 overflow-hidden border-border/60 shadow-soft">
          <div className="bg-gradient-primary p-6 text-primary-foreground">
            <div className="text-xs uppercase opacity-80">Projected monthly cost</div>
            <div className="mt-1 text-5xl font-bold tabular-nums">
              ₹{animatedCost.toFixed(2)}
            </div>
            <DeltaBadge delta={costDelta} unit="₹" />
          </div>

          <div className="space-y-5 p-6">
            <div>
              <div className="text-xs text-muted-foreground">Estimated energy</div>
              <div className="mt-1 text-3xl font-bold">{animatedEnergy.toFixed(1)} kWh</div>
              <DeltaBadge delta={energyDelta} unit="kWh" />
            </div>

            <div className="rounded-xl bg-muted/60 p-4 text-sm">
              <div className="font-semibold">Baseline</div>
              <div className="mt-1 grid grid-cols-2 text-xs">
                <div>Provider</div>
                <div className="text-right">{PRICING[provider].label}</div>

                <div>Cost</div>
                <div className="text-right">₹{baseline.cost.toFixed(2)}</div>

                <div>Energy</div>
                <div className="text-right">{baseline.energy} kWh</div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}

function DeltaBadge({ delta, unit }: { delta: number; unit: string }) {
  const Icon = delta > 0.01 ? TrendingUp : delta < -0.01 ? TrendingDown : Minus;
  const tone =
    delta > 0.01
      ? "text-danger bg-danger/15"
      : delta < -0.01
      ? "text-eco bg-eco/15"
      : "text-muted-foreground bg-muted";

  const sign = delta > 0 ? "+" : "";

  return (
    <div className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>
      <Icon className="h-3 w-3" /> {sign}{delta.toFixed(2)} {unit} vs baseline
    </div>
  );
}