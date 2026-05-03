import { useEffect, useState } from "react";
import { ShoppingCart, Users, HardDrive, Cpu } from "lucide-react";
import { Card } from "@/components/ui/card";
import { calculateCost, PRICING, type Provider } from "@/lib/cloud-pricing";

const SAMPLE = { storage: 500, compute: 200, transfer: 80 };

// fallback rate if API fails
const FALLBACK_RATE = 83;

export function RealLifeExample() {
  const providers: Provider[] = ["aws", "azure", "gcp"];
  const [usdToInr, setUsdToInr] = useState(FALLBACK_RATE);

  // Fetch live exchange rate
  useEffect(() => {
    async function fetchRate() {
      try {
        const res = await fetch("https://api.exchangerate-api.com/v4/latest/USD");
        const data = await res.json();
        if (data?.rates?.INR) {
          setUsdToInr(data.rates.INR);
        }
      } catch (err) {
        console.error("Exchange rate fetch failed, using fallback.");
      }
    }
    fetchRate();
  }, []);

  return (
    <section id="example" className="bg-muted/40 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-12 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-ocean/10 px-3 py-1 text-xs font-semibold text-ocean">
            <ShoppingCart className="h-3.5 w-3.5" /> Real-life scenario
          </div>
          <h2 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
            E-commerce App
          </h2>
          <p className="mt-3 text-muted-foreground">
            A medium-sized online store, estimated monthly.
          </p>
        </div>

        {/* Stats */}
        <div className="mx-auto mb-10 grid max-w-3xl grid-cols-3 gap-4 text-center">
          {[
            { icon: Users, label: "Users", v: "10,000" },
            { icon: HardDrive, label: "Storage", v: "500 GB" },
            { icon: Cpu, label: "Compute", v: "200 hrs" },
          ].map((s) => (
            <Card key={s.label} className="p-4 shadow-soft border-border/60">
              <s.icon className="mx-auto h-5 w-5 text-eco" />
              <div className="mt-2 text-xl font-bold">{s.v}</div>
              <div className="text-xs text-muted-foreground">{s.label}</div>
            </Card>
          ))}
        </div>

        {/* Pricing Cards */}
        <div className="grid gap-6 sm:grid-cols-3">
          {providers.map((p, i) => {
            const r = calculateCost(
              p,
              SAMPLE.storage,
              SAMPLE.compute,
              SAMPLE.transfer
            );

            const isCheapest = providers.every(
              (o) =>
                calculateCost(
                  o,
                  SAMPLE.storage,
                  SAMPLE.compute,
                  SAMPLE.transfer
                ).total >= r.total
            );

            const totalINR = r.total * usdToInr;

            return (
              <Card
                key={p}
                className="group relative overflow-hidden p-6 shadow-soft border-border/60 transition-all duration-300 hover:-translate-y-1 hover:shadow-glow"
                style={{ animationDelay: `${i * 80}ms` }}
              >
                {isCheapest && (
                  <span className="absolute right-4 top-4 rounded-full bg-eco/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-eco">
                    Best value
                  </span>
                )}

                <div className="text-sm text-muted-foreground">
                  {PRICING[p].label}
                </div>

                <div className="mt-2 text-4xl font-bold text-gradient-primary">
                  ₹{totalINR.toFixed(2)}
                </div>

                <div className="mt-1 text-xs text-muted-foreground">
                  / month estimate
                </div>

                <div className="mt-5 space-y-2 text-sm">
                  <Row label="Storage" v={r.storage} rate={usdToInr} />
                  <Row label="Compute" v={r.compute} rate={usdToInr} />
                  <Row label="Transfer" v={r.transfer} rate={usdToInr} />
                </div>

                <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-primary opacity-0 transition-opacity group-hover:opacity-100" />
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// Row Component
function Row({
  label,
  v,
  rate,
}: {
  label: string;
  v: number;
  rate: number;
}) {
  return (
    <div className="flex justify-between border-b border-border/40 pb-1.5 last:border-0">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium tabular-nums">
        ₹{(v * rate).toFixed(2)}
      </span>
    </div>
  );
}