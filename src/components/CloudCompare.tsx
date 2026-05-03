import { useEffect, useState, useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from "recharts";
import { Check, BarChart3 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { calculateCost, PRICING } from "@/lib/cloud-pricing";

const SAMPLE = { storage: 500, compute: 200, transfer: 100 };
const FALLBACK_RATE = 83;

const features = [
  { name: "Pricing", aws: true, azure: true, gcp: true },
  { name: "Scalability", aws: true, azure: true, gcp: true },
  { name: "Performance", aws: true, azure: true, gcp: true },
  { name: "Global Reach", aws: true, azure: true, gcp: true },
  { name: "AI Services", aws: true, azure: true, gcp: true },
];

export function CloudCompare() {
  const [usdToInr, setUsdToInr] = useState(FALLBACK_RATE);

  // ✅ Fetch live exchange rate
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

  // ✅ Convert dataset to INR
  const data = useMemo(() => {
    return (Object.keys(PRICING) as Array<keyof typeof PRICING>).map((p) => {
      const usdCost = calculateCost(p, SAMPLE.storage, SAMPLE.compute, SAMPLE.transfer).total;
      return {
        name: PRICING[p].label,
        cost: +(usdCost * usdToInr).toFixed(2),
        color: PRICING[p].color,
      };
    });
  }, [usdToInr]);

  return (
    <section id="compare" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mb-12 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-eco/10 px-3 py-1 text-xs font-semibold text-eco">
          <BarChart3 className="h-3.5 w-3.5" /> Side-by-side
        </div>
        <h2 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
          AWS vs Azure vs GCP
        </h2>
        <p className="mt-3 text-muted-foreground">
          A quick visual comparison for the same workload.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        {/* Chart */}
        <Card className="lg:col-span-3 p-6 shadow-soft border-border/60">
          <div className="mb-4 flex items-baseline justify-between">
            <h3 className="font-semibold">Monthly cost (sample workload)</h3>
            <span className="text-xs text-muted-foreground">
              500GB · 200hrs · 100GB
            </span>
          </div>

          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />

                {/* ✅ INR axis */}
                <YAxis tickFormatter={(v) => `₹${v}`} />

                <Tooltip
                  formatter={(v: number) => [`₹${v.toFixed(2)}`, "Cost"]}
                />

                <Bar dataKey="cost" radius={[12, 12, 0, 0]}>
                  {data.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Feature Table */}
        <Card className="lg:col-span-2 overflow-hidden shadow-soft border-border/60">
          <div className="bg-gradient-primary p-5 text-primary-foreground">
            <h3 className="font-semibold">Feature parity</h3>
            <p className="text-sm opacity-80">
              All three providers cover the essentials.
            </p>
          </div>

          <div className="divide-y">
            <div className="grid grid-cols-4 px-5 py-3 text-xs text-muted-foreground">
              <div>Feature</div>
              <div className="text-center">AWS</div>
              <div className="text-center">Azure</div>
              <div className="text-center">GCP</div>
            </div>

            {features.map((f) => (
              <div key={f.name} className="grid grid-cols-4 px-5 py-3 text-sm">
                <div>{f.name}</div>
                {(["aws", "azure", "gcp"] as const).map((p) => (
                  <div key={p} className="flex justify-center">
                    {f[p] ? (
                      <Check className="h-4 w-4 text-eco" />
                    ) : (
                      "—"
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </section>
  );
}