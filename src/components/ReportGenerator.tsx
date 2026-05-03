import { useMemo, useState, useEffect } from "react";
import { FileText, Download, X, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useActivity } from "@/hooks/use-activity";
import {
  filterByRange,
  generateAlerts,
  generateSuggestions,
  sustainabilityScore,
  totals,
} from "@/lib/activity-store";

const FALLBACK_RATE = 83;

// ✅ Currency Hook (clean + reusable)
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

export function ReportGenerator() {
  const events = useActivity();
  const [open, setOpen] = useState(false);

  const { format } = useCurrency();

  const recent = useMemo(() => filterByRange(events, 30), [events]);
  const t = useMemo(() => totals(recent), [recent]);
  const score = useMemo(() => sustainabilityScore(events), [events]);
  const tips = useMemo(() => generateSuggestions(events).slice(0, 4), [events]);
  const alerts = useMemo(() => generateAlerts(events), [events]);
  const generatedAt = useMemo(() => new Date().toLocaleString(), [open]);

  const download = () => {
    const lines: string[] = [];

    lines.push("====================================");
    lines.push("  GreenCloud — Sustainability Report ");
    lines.push("====================================");
    lines.push(`Generated: ${generatedAt}`);
    lines.push("");

    lines.push("--- 30-DAY SUMMARY ---");
    lines.push(`Total cost analyzed: ${format(t.cost)} across ${t.costRuns} runs`);
    lines.push(`AI energy used:      ${t.energyWh.toFixed(2)} Wh across ${t.energyRuns} prompts`);
    lines.push(`CO₂ equivalent:      ${t.co2Grams.toFixed(2)} g`);
    lines.push("");

    lines.push("--- SUSTAINABILITY SCORE ---");
    lines.push(`Score: ${score.score}/100 (${score.badge.emoji} ${score.badge.label})`);
    score.breakdown.forEach((b) =>
      lines.push(`  • ${b.label}: ${b.value}/${b.max}`)
    );

    lines.push("");

    if (alerts.length) {
      lines.push("--- ACTIVE ALERTS ---");
      alerts.forEach((a) =>
        lines.push(`  [${a.severity.toUpperCase()}] ${a.title} — ${a.message}`)
      );
      lines.push("");
    }

    lines.push("--- OPTIMIZATION TIPS ---");
    tips.forEach((s, i) => {
      lines.push(`${i + 1}. ${s.title}`);
      lines.push(`   ${s.detail}`);
    });

    lines.push("");
    lines.push("Powered by GreenCloud · Save money. Save energy.");

    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `greencloud-report-${Date.now()}.txt`;
    a.click();

    URL.revokeObjectURL(url);
  };

  return (
    <>
      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20">
        <div className="rounded-3xl bg-gradient-primary p-10 text-center text-white shadow-glow">
          <FileText className="mx-auto h-10 w-10" />
          <h2 className="mt-4 text-4xl font-bold">
            Your full sustainability report
          </h2>
          <p className="mt-2 opacity-90">
            Preview or download your complete cost & energy insights.
          </p>

          <div className="mt-6 flex justify-center gap-3">
            <Button onClick={() => setOpen(true)}>Preview</Button>
            <Button variant="outline" onClick={download}>
              <Download className="mr-2 h-4 w-4" /> Download
            </Button>
          </div>
        </div>
      </section>

      {/* MODAL */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="w-full max-w-3xl rounded-2xl bg-white shadow-xl">
            <div className="flex justify-between p-4 border-b">
              <h3 className="font-semibold">Report Preview</h3>
              <button onClick={() => setOpen(false)}>
                <X />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
              <div className="text-sm text-gray-500">
                Generated {generatedAt}
              </div>

              {/* SUMMARY */}
              <div>
                <h4 className="font-semibold mb-2">Summary</h4>
                <div className="grid grid-cols-3 gap-3">
                  <Stat label="Total cost" value={format(t.cost)} />
                  <Stat label="Energy" value={`${t.energyWh.toFixed(1)} Wh`} />
                  <Stat label="CO₂e" value={`${t.co2Grams.toFixed(1)} g`} />
                </div>
              </div>

              {/* SCORE */}
              <div>
                <h4 className="font-semibold mb-2">Score</h4>
                <div className="text-3xl font-bold">{score.score}</div>
              </div>

              {/* TIPS */}
              <div>
                <h4 className="font-semibold mb-2">Tips</h4>
                {tips.map((s) => (
                  <div key={s.id} className="flex gap-2 text-sm">
                    <CheckCircle2 className="text-green-500" />
                    <div>{s.title}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end p-4 border-t gap-2">
              <Button variant="ghost" onClick={() => setOpen(false)}>
                Close
              </Button>
              <Button onClick={download}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-3 border rounded-lg">
      <div className="text-xs text-gray-500">{label}</div>
      <div className="text-lg font-bold">{value}</div>
    </div>
  );
}