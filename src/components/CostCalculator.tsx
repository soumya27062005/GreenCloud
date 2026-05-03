import { useState, useEffect } from "react";
import { HardDrive, Cpu, Network, Cloud, Calculator, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { calculateCost, PRICING, type Provider } from "@/lib/cloud-pricing";
import { useCountUp } from "@/hooks/use-count-up";
import { trackCost } from "@/lib/activity-store";

// fallback if API fails
const FALLBACK_RATE = 83;

// Money Component (now INR)
function Money({ value, rate }: { value: number; rate: number }) {
  const v = useCountUp(value * rate);
  return <>₹{v.toFixed(2)}</>;
}

export function CostCalculator() {
  const [storage, setStorage] = useState(500);
  const [compute, setCompute] = useState(200);
  const [transfer, setTransfer] = useState(100);
  const [provider, setProvider] = useState<Provider>("aws");
  const [result, setResult] = useState<ReturnType<typeof calculateCost> | null>(null);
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
      } catch {
        console.warn("Using fallback INR rate");
      }
    }
    fetchRate();
  }, []);

  const handleCalc = () => {
    setResult(calculateCost(provider, storage, compute, transfer));
    trackCost({ provider, storage, compute, transfer });
  };

  const downloadReport = () => {
    if (!result) return;

    const lines = [
      "GreenCloud Cost Report",
      `Provider: ${PRICING[provider].label}`,
      `Storage: ${storage} GB → ₹${(result.storage * usdToInr).toFixed(2)}`,
      `Compute: ${compute} hrs → ₹${(result.compute * usdToInr).toFixed(2)}`,
      `Transfer: ${transfer} GB → ₹${(result.transfer * usdToInr).toFixed(2)}`,
      `TOTAL: ₹${(result.total * usdToInr).toFixed(2)}`,
    ].join("\n");

    const blob = new Blob([lines], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "greencloud-report.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const fields = [
    { icon: HardDrive, label: "Storage (GB)", value: storage, set: setStorage },
    { icon: Cpu, label: "Compute Hours", value: compute, set: setCompute },
    { icon: Network, label: "Data Transfer (GB)", value: transfer, set: setTransfer },
  ];

  return (
    <section id="calculator" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
      <div className="mb-12 text-center">
        <div className="inline-flex items-center gap-2 rounded-full bg-eco/10 px-3 py-1 text-xs font-semibold text-eco">
          <Calculator className="h-3.5 w-3.5" /> Cost Calculator
        </div>
        <h2 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
          Estimate your cloud bill
        </h2>
        <p className="mt-3 text-muted-foreground">
          Plug in usage and see costs across providers instantly.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        {/* Input */}
        <Card className="lg:col-span-3 p-6 sm:p-8 shadow-soft border-border/60">
          <div className="grid gap-5 sm:grid-cols-2">
            {fields.map((f) => (
              <div key={f.label} className="space-y-2">
                <Label className="flex items-center gap-2 text-sm font-medium">
                  <f.icon className="h-4 w-4 text-eco" /> {f.label}
                </Label>
                <Input
                  type="number"
                  min={0}
                  value={f.value}
                  onChange={(e) => f.set(Number(e.target.value) || 0)}
                  className="h-11 rounded-xl"
                />
              </div>
            ))}

            <div className="space-y-2">
              <Label className="flex items-center gap-2 text-sm font-medium">
                <Cloud className="h-4 w-4 text-ocean" /> Provider
              </Label>
              <Select value={provider} onValueChange={(v) => setProvider(v as Provider)}>
                <SelectTrigger className="h-11 rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="aws">AWS</SelectItem>
                  <SelectItem value="azure">Azure</SelectItem>
                  <SelectItem value="gcp">GCP</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button
            onClick={handleCalc}
            size="lg"
            className="mt-6 w-full rounded-xl bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-95"
          >
            Calculate Cost
          </Button>
        </Card>

        {/* Result */}
        <Card className="lg:col-span-2 overflow-hidden border-border/60 shadow-soft">
          {result ? (
            <div className="flex h-full flex-col animate-slide-up">
              <div className="bg-gradient-primary p-6 text-primary-foreground">
                <div className="text-sm opacity-80">Total Estimated Cost</div>
                <div className="mt-1 text-5xl font-bold tracking-tight">
                  <Money value={result.total} rate={usdToInr} />
                </div>
                <div className="mt-1 text-sm opacity-80">
                  on {PRICING[provider].label} / month
                </div>
              </div>

              <div className="flex-1 space-y-4 p-6">
                {[
                  { label: "Storage", icon: HardDrive, v: result.storage },
                  { label: "Compute", icon: Cpu, v: result.compute },
                  { label: "Transfer", icon: Network, v: result.transfer },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between border-b border-border/50 pb-3 last:border-0"
                  >
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <row.icon className="h-4 w-4 text-eco" /> {row.label}
                    </div>
                    <div className="font-semibold tabular-nums">
                      <Money value={row.v} rate={usdToInr} />
                    </div>
                  </div>
                ))}

                <Button onClick={downloadReport} variant="outline" className="mt-2 w-full rounded-xl">
                  <Download className="mr-2 h-4 w-4" /> Download Report
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex h-full min-h-[300px] flex-col items-center justify-center p-8 text-center text-muted-foreground">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
                <Calculator className="h-7 w-7 text-eco" />
              </div>
              <p className="mt-4 text-sm">
                Enter your usage and click{" "}
                <span className="font-semibold text-foreground">
                  Calculate Cost
                </span>{" "}
                to see results.
              </p>
            </div>
          )}
        </Card>
      </div>
    </section>
  );
}