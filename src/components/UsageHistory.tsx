import { useMemo, useState, useEffect } from "react";
import {
  Area, AreaChart, CartesianGrid, Cell, Legend,
  Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import { Activity, Cloud, DollarSign, Zap, History as HistoryIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useActivity } from "@/hooks/use-activity";
import {
  dailySeries,
  filterByRange,
  providerUsage,
  totals,
  type RangeDays,
} from "@/lib/activity-store";
import { PRICING } from "@/lib/cloud-pricing";

const FALLBACK_RATE = 83;

function useCurrency() {
  const [rate, setRate] = useState(FALLBACK_RATE);

  useEffect(() => {
    async function fetchRate() {
      try {
        const res = await fetch("https://api.exchangerate-api.com/v4/latest/USD");
        const data = await res.json();
        if (data?.rates?.INR) setRate(data.rates.INR);
      } catch {
        console.warn("Using fallback INR rate");
      }
    }
    fetchRate();
  }, []);

  const format = (usd: number) => `₹${(usd * rate).toFixed(2)}`;

  return { rate, format };
}

const RANGES: { label: string; days: RangeDays }[] = [
  { label: "7 days", days: 7 },
  { label: "30 days", days: 30 },
  { label: "90 days", days: 90 },
];

export function UsageHistory() {
  const events = useActivity();
  const [range, setRange] = useState<RangeDays>(7);
  const { format, rate } = useCurrency();

  const filtered = useMemo(() => filterByRange(events, range), [events, range]);
  const seriesRaw = useMemo(() => dailySeries(filtered, range), [filtered, range]);
  const usage = useMemo(() => providerUsage(filtered), [filtered]);
  const t = useMemo(() => totals(filtered), [filtered]);

  // ✅ Convert chart data to INR
  const series = useMemo(() => {
    return seriesRaw.map((d) => ({
      ...d,
      cost: d.cost * rate,
    }));
  }, [seriesRaw, rate]);

  const topProvider = usage.reduce((a, b) => (b.value > a.value ? b : a), usage[0]);

  const stats = [
    {
      icon: DollarSign,
      label: "Total cost",
      value: format(t.cost),
      sub: `${t.costRuns} runs`,
      tone: "text-eco",
    },
    {
      icon: Zap,
      label: "Energy used",
      value: `${t.energyWh.toFixed(1)} Wh`,
      sub: `${t.co2Grams.toFixed(1)} g CO₂e`,
      tone: "text-ocean",
    },
    {
      icon: Activity,
      label: "AI prompts",
      value: `${t.energyRuns}`,
      sub: "analyzed",
      tone: "text-eco",
    },
    {
      icon: Cloud,
      label: "Top provider",
      value: topProvider?.value ? topProvider.name : "—",
      sub: `${topProvider?.value || 0} calc${topProvider?.value === 1 ? "" : "s"}`,
      tone: "text-ocean",
    },
  ];

  return (
    <section className="bg-muted/40 py-20">
      <div className="mx-auto max-w-7xl px-4">
        {/* Header */}
        <div className="mb-10 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-ocean/10 px-3 py-1 text-xs font-semibold text-ocean">
            <HistoryIcon className="h-3.5 w-3.5" /> Usage History
          </div>
          <h2 className="mt-4 text-4xl font-bold">Your activity dashboard</h2>

          <div className="mt-5 flex justify-center gap-2">
            {RANGES.map((r) => (
              <button
                key={r.days}
                onClick={() => setRange(r.days)}
                className={`px-4 py-1.5 text-xs rounded-full ${
                  range === r.days
                    ? "bg-gradient-primary text-white"
                    : "text-muted-foreground"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s) => (
            <Card key={s.label} className="p-5">
              <div className="flex justify-between text-xs text-muted-foreground">
                {s.label}
                <s.icon className={`h-4 w-4 ${s.tone}`} />
              </div>
              <div className="mt-2 text-3xl font-bold">{s.value}</div>
              <div className="text-xs text-muted-foreground">{s.sub}</div>
            </Card>
          ))}
        </div>

        {/* Charts */}
        <div className="grid gap-6 lg:grid-cols-5">
          {/* Area Chart */}
          <Card className="lg:col-span-3 p-6">
            <h3 className="mb-4 font-semibold">Cost & energy over time</h3>

            <div className="h-72">
              <ResponsiveContainer>
                <AreaChart data={series}>
                  <CartesianGrid strokeDasharray="3 3" />

                  <XAxis dataKey="date" />

                  {/* ✅ INR axis */}
                  <YAxis
                    yAxisId="left"
                    tickFormatter={(v) => `₹${v}`}
                  />

                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tickFormatter={(v) => `${v}Wh`}
                  />

                  {/* ✅ Tooltip fixed */}
                  <Tooltip
                    formatter={(value: number, name: string) => {
                      if (name === "cost") return [`₹${value.toFixed(2)}`, "Cost"];
                      if (name === "energyWh") return [`${value} Wh`, "Energy"];
                      return value;
                    }}
                  />

                  <Legend />

                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="cost"
                    name="Cost (₹)"
                    stroke="#22c55e"
                    fillOpacity={0.2}
                  />

                  <Area
                    yAxisId="right"
                    type="monotone"
                    dataKey="energyWh"
                    name="Energy (Wh)"
                    stroke="#3b82f6"
                    fillOpacity={0.2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Pie Chart */}
          <Card className="lg:col-span-2 p-6">
            <h3 className="mb-4 font-semibold">Platform usage</h3>

            <div className="h-60">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={usage} dataKey="value" nameKey="name">
                    {usage.map((u) => (
                      <Cell key={u.key} fill={u.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}