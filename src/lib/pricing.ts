// Estimated USD pricing per 1,000,000 tokens (prompt / completion)
// Conservative defaults ensure unknown models still track spend reliably.

interface ModelRate {
  inputPer1M: number;
  outputPer1M: number;
}

const MODEL_RATES: Array<{ match: string; rate: ModelRate }> = [
  { match: "gpt-4.1-nano", rate: { inputPer1M: 0.1, outputPer1M: 0.4 } },
  { match: "gpt-4.1-mini", rate: { inputPer1M: 0.4, outputPer1M: 1.6 } },
  { match: "gpt-4.1", rate: { inputPer1M: 2.0, outputPer1M: 8.0 } },
  { match: "gpt-4o-mini", rate: { inputPer1M: 0.15, outputPer1M: 0.6 } },
  { match: "gpt-4o", rate: { inputPer1M: 2.5, outputPer1M: 10.0 } },
  { match: "gpt-4-turbo", rate: { inputPer1M: 10.0, outputPer1M: 30.0 } },
  { match: "gpt-3.5-turbo", rate: { inputPer1M: 0.5, outputPer1M: 1.5 } },
  { match: "o4-mini", rate: { inputPer1M: 1.1, outputPer1M: 4.4 } },
  { match: "o3-mini", rate: { inputPer1M: 1.1, outputPer1M: 4.4 } },
  { match: "o3", rate: { inputPer1M: 2.0, outputPer1M: 8.0 } },
  { match: "o1-mini", rate: { inputPer1M: 1.1, outputPer1M: 4.4 } },
  { match: "o1", rate: { inputPer1M: 15.0, outputPer1M: 60.0 } },
  { match: "deepseek-reasoner", rate: { inputPer1M: 0.55, outputPer1M: 2.19 } },
  { match: "deepseek-chat", rate: { inputPer1M: 0.27, outputPer1M: 1.1 } },
  { match: "llama-3.3-70b", rate: { inputPer1M: 0.59, outputPer1M: 0.79 } },
  { match: "llama-3.1-8b", rate: { inputPer1M: 0.05, outputPer1M: 0.08 } },
  { match: "mixtral-8x7b", rate: { inputPer1M: 0.24, outputPer1M: 0.24 } },
  { match: "claude-3-5-sonnet", rate: { inputPer1M: 3.0, outputPer1M: 15.0 } },
  { match: "claude-sonnet-4", rate: { inputPer1M: 3.0, outputPer1M: 15.0 } },
  { match: "claude-3-5-haiku", rate: { inputPer1M: 0.8, outputPer1M: 4.0 } },
  { match: "gemini-2.5-flash", rate: { inputPer1M: 0.3, outputPer1M: 2.5 } },
  { match: "gemini-2.5-pro", rate: { inputPer1M: 1.25, outputPer1M: 10.0 } },
];

const FALLBACK_RATE: ModelRate = { inputPer1M: 0.5, outputPer1M: 1.5 };

export function estimateCostUsd(
  model: string,
  promptTokens: number,
  completionTokens: number
): number {
  const normalized = model.toLowerCase();
  const matched = MODEL_RATES.find((entry) => normalized.includes(entry.match));
  const rate = matched ? matched.rate : FALLBACK_RATE;

  const p = Math.max(0, Number.isFinite(promptTokens) ? promptTokens : 0);
  const c = Math.max(0, Number.isFinite(completionTokens) ? completionTokens : 0);

  const cost = (p * rate.inputPer1M + c * rate.outputPer1M) / 1_000_000;
  return Number(cost.toFixed(8));
}

export function estimateTokensFromText(text: string): number {
  if (!text) return 0;
  return Math.max(1, Math.ceil(text.length / 4));
}

export function formatUsd(amount: number, digits?: number): string {
  const val = Number.isFinite(amount) ? amount : 0;
  if (digits !== undefined) return `$${val.toFixed(digits)}`;
  if (val === 0) return "$0.00";
  if (val < 0.01) return `$${val.toFixed(6)}`;
  if (val < 1) return `$${val.toFixed(4)}`;
  return `$${val.toFixed(2)}`;
}
