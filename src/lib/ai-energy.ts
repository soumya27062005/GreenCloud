// Realistic-ish AI energy model for demo purposes.
// Sources of inspiration: published estimates for LLM inference energy
// (Patterson et al., Luccioni et al., EPRI 2024). Numbers are approximate
// and intended to illustrate relative differences, not exact measurements.

export type ModelId =
  | "gpt-4o"
  | "gpt-4o-mini"
  | "claude-sonnet"
  | "claude-haiku"
  | "gemini-pro"
  | "gemini-flash"
  | "llama-70b"
  | "llama-8b";

export type ProviderId = "openai" | "anthropic" | "google" | "aws" | "azure" | "gcp";

export interface ModelInfo {
  id: ModelId;
  label: string;
  // Wh per 1k tokens (combined input+output, inference only). Larger / denser
  // models cost more energy per token. Mixture-of-experts and small models
  // are noticeably cheaper.
  whPer1kTokens: number;
  // Output tokens are ~3x more energy-expensive than input tokens (decode vs prefill).
  category: "frontier" | "mid" | "small";
}

export const MODELS: ModelInfo[] = [
  { id: "gpt-4o",         label: "GPT-4o",            whPer1kTokens: 2.9, category: "frontier" },
  { id: "claude-sonnet",  label: "Claude Sonnet",     whPer1kTokens: 2.6, category: "frontier" },
  { id: "gemini-pro",     label: "Gemini 1.5 Pro",    whPer1kTokens: 2.4, category: "frontier" },
  { id: "llama-70b",      label: "Llama 3 70B",       whPer1kTokens: 2.1, category: "frontier" },
  { id: "gpt-4o-mini",    label: "GPT-4o mini",       whPer1kTokens: 0.45, category: "mid" },
  { id: "claude-haiku",   label: "Claude Haiku",      whPer1kTokens: 0.4,  category: "mid" },
  { id: "gemini-flash",   label: "Gemini 1.5 Flash",  whPer1kTokens: 0.35, category: "mid" },
  { id: "llama-8b",       label: "Llama 3 8B",        whPer1kTokens: 0.18, category: "small" },
];

// Provider PUE (datacenter overhead) and grid carbon intensity (gCO2/kWh).
// Indicative regional averages.
export const PROVIDERS: Record<ProviderId, { label: string; pue: number; gridGCO2PerKwh: number }> = {
  openai:    { label: "OpenAI",        pue: 1.15, gridGCO2PerKwh: 380 },
  anthropic: { label: "Anthropic",     pue: 1.12, gridGCO2PerKwh: 350 },
  google:    { label: "Google",        pue: 1.10, gridGCO2PerKwh: 320 },
  aws:       { label: "AWS",           pue: 1.15, gridGCO2PerKwh: 410 },
  azure:     { label: "Azure",         pue: 1.18, gridGCO2PerKwh: 360 },
  gcp:       { label: "Google Cloud",  pue: 1.10, gridGCO2PerKwh: 320 },
};

export function estimateTokens(text: string): number {
  // ~4 chars per token heuristic, with a word-count floor.
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const byChars = Math.ceil(trimmed.length / 4);
  const byWords = Math.ceil(trimmed.split(/\s+/).filter(Boolean).length * 1.3);
  return Math.max(byChars, byWords);
}

export interface EnergyEstimate {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  energyWh: number;       // including PUE
  co2Grams: number;       // grams CO2e
  level: "low" | "medium" | "high";
  equivalents: { phoneCharges: number; ledMinutes: number; googleSearches: number };
}

export function estimateEnergy(
  prompt: string,
  modelId: ModelId,
  providerId: ProviderId,
  expectedOutputTokens?: number,
): EnergyEstimate {
  const model = MODELS.find((m) => m.id === modelId) ?? MODELS[0];
  const provider = PROVIDERS[providerId];

  const inputTokens = estimateTokens(prompt);
  // Default: assume the model replies with ~1.5x the prompt length, capped.
  const outputTokens = Math.max(
    1,
    Math.min(4000, expectedOutputTokens ?? Math.round(inputTokens * 1.5 + 60)),
  );

  // Decode (output) tokens cost ~3x more than prefill (input) tokens.
  const weightedTokens = inputTokens + outputTokens * 3;
  const baseWh = (weightedTokens / 1000) * model.whPer1kTokens;
  const energyWh = +(baseWh * provider.pue).toFixed(3);

  const co2Grams = +((energyWh / 1000) * provider.gridGCO2PerKwh).toFixed(2);

  // Levels are calibrated against frontier-model energy ranges.
  let level: EnergyEstimate["level"] = "low";
  if (energyWh > 8) level = "high";
  else if (energyWh > 2) level = "medium";

  const equivalents = {
    // Phone battery ≈ 18 Wh
    phoneCharges: +(energyWh / 18).toFixed(3),
    // 10W LED bulb: minutes lit
    ledMinutes: +((energyWh / 10) * 60).toFixed(1),
    // ~0.3 Wh per Google search (older estimate)
    googleSearches: +(energyWh / 0.3).toFixed(1),
  };

  return { inputTokens, outputTokens, totalTokens: inputTokens + outputTokens, energyWh, co2Grams, level, equivalents };
}

export function tipFor(level: EnergyEstimate["level"], model: ModelInfo): string {
  if (level === "high") {
    return `Heavy load on ${model.label}. Try a smaller model (e.g. Haiku/Flash/mini) or shorten the prompt and cap output length.`;
  }
  if (level === "medium") {
    return `Reasonable usage. You could cut energy ~5x by switching to a small model when accuracy allows.`;
  }
  return `Efficient! ${model.label} handles this prompt with minimal energy.`;
}
