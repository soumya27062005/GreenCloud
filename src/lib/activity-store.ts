// Lightweight localStorage-backed activity tracker.
// Records cost calculations and AI energy analyses, then exposes derived
// analytics: trends, totals, sustainability score, suggestions, alerts.

import { calculateCost, PRICING, type Provider } from "./cloud-pricing";
import { estimateEnergy, MODELS, PROVIDERS, type ModelId, type ProviderId } from "./ai-energy";

const KEY = "greencloud:activity:v1";

export type CostEvent = {
  kind: "cost";
  ts: number;
  provider: Provider;
  storage: number;
  compute: number;
  transfer: number;
  total: number;
};

export type EnergyEvent = {
  kind: "energy";
  ts: number;
  modelId: ModelId;
  providerId: ProviderId;
  inputTokens: number;
  outputTokens: number;
  energyWh: number;
  co2Grams: number;
  level: "low" | "medium" | "high";
};

export type Activity = CostEvent | EnergyEvent;

type Listener = (events: Activity[]) => void;
const listeners = new Set<Listener>();

function read(): Activity[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Activity[];
  } catch {
    return [];
  }
}

function write(events: Activity[]) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(events.slice(-200)));
  listeners.forEach((l) => l(events));
}

export function getActivity(): Activity[] {
  return read();
}

export function trackCost(input: { provider: Provider; storage: number; compute: number; transfer: number }) {
  const r = calculateCost(input.provider, input.storage, input.compute, input.transfer);
  const ev: CostEvent = {
    kind: "cost",
    ts: Date.now(),
    provider: input.provider,
    storage: input.storage,
    compute: input.compute,
    transfer: input.transfer,
    total: +r.total.toFixed(2),
  };
  write([...read(), ev]);
  return ev;
}

export function trackEnergy(input: { prompt: string; modelId: ModelId; providerId: ProviderId; outputTokens: number }) {
  const e = estimateEnergy(input.prompt, input.modelId, input.providerId, input.outputTokens);
  const ev: EnergyEvent = {
    kind: "energy",
    ts: Date.now(),
    modelId: input.modelId,
    providerId: input.providerId,
    inputTokens: e.inputTokens,
    outputTokens: e.outputTokens,
    energyWh: e.energyWh,
    co2Grams: e.co2Grams,
    level: e.level,
  };
  write([...read(), ev]);
  return ev;
}

export function clearActivity() {
  write([]);
}

export function seedDemoActivity() {
  // Backfill 14 days of plausible synthetic data so dashboards aren't empty.
  const now = Date.now();
  const day = 86400_000;
  const providers: Provider[] = ["aws", "azure", "gcp"];
  const models: ModelId[] = ["gpt-4o", "gpt-4o-mini", "claude-haiku", "gemini-flash", "llama-8b"];
  const aiProviders: ProviderId[] = ["openai", "anthropic", "google", "aws"];
  const seeded: Activity[] = [];
  for (let d = 13; d >= 0; d--) {
    const base = now - d * day;
    const cAmount = 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < cAmount; i++) {
      const provider = providers[Math.floor(Math.random() * providers.length)];
      const storage = 200 + Math.floor(Math.random() * 800);
      const compute = 80 + Math.floor(Math.random() * 400);
      const transfer = 50 + Math.floor(Math.random() * 200);
      const r = calculateCost(provider, storage, compute, transfer);
      seeded.push({
        kind: "cost", ts: base + i * 3600_000, provider, storage, compute, transfer,
        total: +r.total.toFixed(2),
      });
    }
    const eAmount = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < eAmount; i++) {
      const modelId = models[Math.floor(Math.random() * models.length)];
      const providerId = aiProviders[Math.floor(Math.random() * aiProviders.length)];
      const promptLen = 30 + Math.floor(Math.random() * 400);
      const fakePrompt = "x".repeat(promptLen);
      const out = 80 + Math.floor(Math.random() * 800);
      const e = estimateEnergy(fakePrompt, modelId, providerId, out);
      seeded.push({
        kind: "energy", ts: base + 3600_000 + i * 1800_000, modelId, providerId,
        inputTokens: e.inputTokens, outputTokens: e.outputTokens,
        energyWh: e.energyWh, co2Grams: e.co2Grams, level: e.level,
      });
    }
  }
  write([...read(), ...seeded]);
}

export function subscribe(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

// ---------- Derived analytics ----------

export type RangeDays = 7 | 30 | 90;

export function filterByRange(events: Activity[], days: RangeDays): Activity[] {
  const cutoff = Date.now() - days * 86400_000;
  return events.filter((e) => e.ts >= cutoff);
}

export function dailySeries(events: Activity[], days: RangeDays) {
  const day = 86400_000;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const buckets: { date: string; ts: number; cost: number; energyWh: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const ts = today.getTime() - i * day;
    buckets.push({
      date: new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
      ts, cost: 0, energyWh: 0,
    });
  }
  for (const ev of events) {
    const idx = buckets.findIndex((b) => ev.ts >= b.ts && ev.ts < b.ts + day);
    if (idx === -1) continue;
    if (ev.kind === "cost") buckets[idx].cost += ev.total;
    else buckets[idx].energyWh += ev.energyWh;
  }
  return buckets.map((b) => ({ ...b, cost: +b.cost.toFixed(2), energyWh: +b.energyWh.toFixed(2) }));
}

export function providerUsage(events: Activity[]) {
  const counts: Record<string, number> = { aws: 0, azure: 0, gcp: 0 };
  for (const ev of events) {
    if (ev.kind === "cost") counts[ev.provider] = (counts[ev.provider] ?? 0) + 1;
  }
  return (Object.keys(counts) as Provider[]).map((p) => ({
    name: PRICING[p].label, value: counts[p], key: p, color: PRICING[p].color,
  }));
}

export function totals(events: Activity[]) {
  let cost = 0, energyWh = 0, co2 = 0, costN = 0, energyN = 0;
  for (const ev of events) {
    if (ev.kind === "cost") { cost += ev.total; costN++; }
    else { energyWh += ev.energyWh; co2 += ev.co2Grams; energyN++; }
  }
  return {
    cost: +cost.toFixed(2),
    energyWh: +energyWh.toFixed(2),
    co2Grams: +co2.toFixed(2),
    costRuns: costN,
    energyRuns: energyN,
  };
}

export function topProvider(events: Activity[]): Provider | null {
  const usage = providerUsage(events);
  const max = usage.reduce((a, b) => (b.value > a.value ? b : a), usage[0]);
  return max && max.value > 0 ? (max.key as Provider) : null;
}

// ---------- Suggestions ----------

export type Suggestion = {
  id: string;
  icon: "cost" | "energy" | "switch" | "model" | "tip";
  title: string;
  detail: string;
  impact: "high" | "medium" | "low";
};

export function generateSuggestions(events: Activity[]): Suggestion[] {
  const out: Suggestion[] = [];
  const recent = filterByRange(events, 30);
  const cost = recent.filter((e): e is CostEvent => e.kind === "cost");
  const energy = recent.filter((e): e is EnergyEvent => e.kind === "energy");

  if (cost.length) {
    const last = cost[cost.length - 1];
    // Provider switch suggestion
    const alts = (Object.keys(PRICING) as Provider[])
      .filter((p) => p !== last.provider)
      .map((p) => ({ p, total: calculateCost(p, last.storage, last.compute, last.transfer).total }));
    const cheapest = alts.reduce((a, b) => (b.total < a.total ? b : a));
    if (cheapest.total < last.total - 0.5) {
      const save = (last.total - cheapest.total).toFixed(2);
      out.push({
        id: "switch-provider",
        icon: "switch",
        title: `Switch to ${PRICING[cheapest.p].label} for this workload`,
        detail: `Same usage costs $${cheapest.total.toFixed(2)} on ${PRICING[cheapest.p].label} vs $${last.total.toFixed(2)} on ${PRICING[last.provider].label}. Save ~$${save}/mo.`,
        impact: +save > 5 ? "high" : "medium",
      });
    }
    // Compute reduction
    if (last.compute > 100) {
      const newCompute = last.compute * 0.8;
      const newCost = calculateCost(last.provider, last.storage, newCompute, last.transfer).total;
      out.push({
        id: "reduce-compute",
        icon: "cost",
        title: "Reduce compute hours by 20%",
        detail: `Trimming compute from ${last.compute}h → ${newCompute.toFixed(0)}h saves ~$${(last.total - newCost).toFixed(2)}/mo. Use autoscaling or spot instances.`,
        impact: "medium",
      });
    }
    // Storage tiering
    if (last.storage > 600) {
      out.push({
        id: "tier-storage",
        icon: "tip",
        title: "Move cold data to archival storage",
        detail: `You're storing ${last.storage} GB. Tiering 40% to cold storage (Glacier / Archive) typically cuts storage cost by 60-80%.`,
        impact: "medium",
      });
    }
  }

  if (energy.length) {
    const heavy = energy.filter((e) => e.level === "high");
    const avgWh = energy.reduce((s, e) => s + e.energyWh, 0) / energy.length;
    if (heavy.length >= 2) {
      out.push({
        id: "smaller-model",
        icon: "model",
        title: "Switch heavy prompts to a smaller model",
        detail: `${heavy.length} high-energy AI runs detected. Try Haiku / Flash / mini models — typically 5-8x less energy with similar quality for routine tasks.`,
        impact: "high",
      });
    }
    const longOutputs = energy.filter((e) => e.outputTokens > 800);
    if (longOutputs.length >= 2) {
      out.push({
        id: "shorten-output",
        icon: "energy",
        title: "Cap AI output length",
        detail: `${longOutputs.length} runs produced 800+ output tokens. Output decoding costs ~3x more energy than prefill. Add a max_tokens cap.`,
        impact: "medium",
      });
    }
    if (avgWh < 1 && energy.length > 3) {
      out.push({
        id: "well-done",
        icon: "tip",
        title: "Your AI usage is already efficient",
        detail: `Avg ${avgWh.toFixed(2)} Wh/prompt. Keep batching small prompts together to amortize overhead even further.`,
        impact: "low",
      });
    }
  }

  if (!out.length) {
    out.push({
      id: "empty",
      icon: "tip",
      title: "Run a few calculations to unlock advice",
      detail: "Use the cost calculator and AI energy analyzer above. The advisor will surface tailored suggestions here.",
      impact: "low",
    });
  }
  return out;
}

// ---------- Sustainability score ----------

export function sustainabilityScore(events: Activity[]): {
  score: number;
  badge: { label: string; emoji: string };
  breakdown: { label: string; value: number; max: number }[];
} {
  const recent = filterByRange(events, 30);
  const cost = recent.filter((e): e is CostEvent => e.kind === "cost");
  const energy = recent.filter((e): e is EnergyEvent => e.kind === "energy");

  // Energy efficiency (40): lower avg Wh = better
  const avgWh = energy.length ? energy.reduce((s, e) => s + e.energyWh, 0) / energy.length : 0;
  const energyScore = energy.length === 0 ? 20 : Math.max(0, Math.min(40, 40 - avgWh * 4));

  // Model choice (25): prefer small/mid models
  let modelScore = 12;
  if (energy.length) {
    const small = energy.filter((e) => {
      const m = MODELS.find((x) => x.id === e.modelId);
      return m && m.category !== "frontier";
    }).length;
    modelScore = Math.round((small / energy.length) * 25);
  }

  // Provider greenness (20): lower grid intensity = better
  let providerScore = 10;
  if (energy.length) {
    const avgGrid = energy.reduce((s, e) => s + PROVIDERS[e.providerId].gridGCO2PerKwh, 0) / energy.length;
    providerScore = Math.max(0, Math.min(20, 20 - (avgGrid - 280) / 10));
  }

  // Cost discipline (15): consistent, not exploding
  let costScore = 10;
  if (cost.length >= 2) {
    const avg = cost.reduce((s, c) => s + c.total, 0) / cost.length;
    costScore = avg < 50 ? 15 : avg < 150 ? 12 : avg < 300 ? 8 : 4;
  }

  const score = Math.round(energyScore + modelScore + providerScore + costScore);
  const clamped = Math.max(0, Math.min(100, score));

  let badge = { label: "Eco Beginner", emoji: "🌱" };
  if (clamped >= 80) badge = { label: "Sustainability Pro", emoji: "🌳" };
  else if (clamped >= 55) badge = { label: "Green User", emoji: "🌿" };

  return {
    score: clamped,
    badge,
    breakdown: [
      { label: "Energy efficiency", value: Math.round(energyScore), max: 40 },
      { label: "Model choice", value: Math.round(modelScore), max: 25 },
      { label: "Provider greenness", value: Math.round(providerScore), max: 20 },
      { label: "Cost discipline", value: Math.round(costScore), max: 15 },
    ],
  };
}

// ---------- Alerts ----------

export type Alert = {
  id: string;
  severity: "warning" | "info" | "danger";
  title: string;
  message: string;
};

export function generateAlerts(events: Activity[]): Alert[] {
  const out: Alert[] = [];
  const week = filterByRange(events, 7);
  const prevWeek = events.filter((e) => {
    const d = Date.now() - e.ts;
    return d >= 7 * 86400_000 && d < 14 * 86400_000;
  });

  const wkCost = week.filter((e): e is CostEvent => e.kind === "cost").reduce((s, e) => s + e.total, 0);
  const prevCost = prevWeek.filter((e): e is CostEvent => e.kind === "cost").reduce((s, e) => s + e.total, 0);
  if (prevCost > 0 && wkCost > prevCost * 1.25) {
    out.push({
      id: "cost-spike",
      severity: "danger",
      title: "Cost is rising fast",
      message: `This week's cost ($${wkCost.toFixed(0)}) is ${Math.round(((wkCost - prevCost) / prevCost) * 100)}% higher than last week.`,
    });
  }

  const wkEnergy = week.filter((e): e is EnergyEvent => e.kind === "energy");
  const heavy = wkEnergy.filter((e) => e.level === "high").length;
  if (heavy >= 3) {
    out.push({
      id: "high-energy",
      severity: "warning",
      title: "High AI energy usage detected",
      message: `${heavy} prompts ran on frontier models this week. Consider switching to smaller models for routine tasks.`,
    });
  }

  const wkCo2 = wkEnergy.reduce((s, e) => s + e.co2Grams, 0);
  if (wkCo2 > 100) {
    out.push({
      id: "co2-week",
      severity: "info",
      title: "Carbon footprint update",
      message: `Your AI prompts emitted ~${wkCo2.toFixed(0)} g CO₂e this week. That's ~${(wkCo2 / 8).toFixed(1)} km of driving.`,
    });
  }

  return out;
}
