export type Provider = "aws" | "azure" | "gcp";

// Approximate per-unit pricing (USD). Indicative figures for demo purposes.
export const PRICING: Record<Provider, { storage: number; compute: number; transfer: number; label: string; color: string }> = {
  aws:   { storage: 0.023, compute: 0.0464, transfer: 0.09, label: "AWS",   color: "var(--chart-4)" },
  azure: { storage: 0.0184, compute: 0.0496, transfer: 0.087, label: "Azure", color: "var(--chart-2)" },
  gcp:   { storage: 0.020, compute: 0.0475, transfer: 0.08, label: "GCP",   color: "var(--chart-1)" },
};

export function calculateCost(p: Provider, storage: number, compute: number, transfer: number) {
  const r = PRICING[p];
  const s = storage * r.storage;
  const c = compute * r.compute;
  const t = transfer * r.transfer;
  return { storage: s, compute: c, transfer: t, total: s + c + t };
}
