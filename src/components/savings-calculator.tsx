"use client";

import { useState, useMemo } from "react";
import { Calculator } from "lucide-react";

const MODELS = [
  { id: "gpt-4o", name: "GPT-4o / Claude Sonnet", avgPer1kUsd: 0.009 },
  { id: "gemini-flash", name: "Gemini Flash / GPT-4o-mini", avgPer1kUsd: 0.0005 },
  { id: "opus", name: "High-Reasoning / Opus Class", avgPer1kUsd: 0.03 },
  { id: "deepseek", name: "DeepSeek / Groq Fast", avgPer1kUsd: 0.0008 },
] as const;

export function SavingsCalculator() {
  const [dailyCalls, setDailyCalls] = useState(250);
  const [avgTokens, setAvgTokens] = useState(1800);
  const [loopsPerMonth, setLoopsPerMonth] = useState(3);
  const [modelId, setModelId] = useState<string>(MODELS[0].id);

  const stats = useMemo(() => {
    const model = MODELS.find((m) => m.id === modelId) ?? MODELS[0];
    const monthlyBaseUsd = (dailyCalls * 30 * (avgTokens / 1000)) * model.avgPer1kUsd;
    const clampSavedUsd = monthlyBaseUsd * 0.22;
    const loopSavedUsd = loopsPerMonth * 180 * (avgTokens / 1000) * model.avgPer1kUsd;
    const totalSavedUsd = clampSavedUsd + loopSavedUsd;
    return {
      monthlyBaseUsd,
      clampSavedUsd,
      loopSavedUsd,
      totalSavedUsd,
      totalSavedInr: Math.round(totalSavedUsd * 84),
    };
  }, [dailyCalls, avgTokens, loopsPerMonth, modelId]);

  return (
    <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted">
            <Calculator className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
            Savings estimator
          </div>
          <h2 className="text-lg font-semibold tracking-tight text-ink">
            Monthly spend protected
          </h2>
        </div>
        <div className="text-right">
          <div className="text-2xl font-semibold font-mono tabular text-ink">
            ${stats.totalSavedUsd.toFixed(0)}
            <span className="text-xs font-normal text-ink-subtle">/mo</span>
          </div>
          <div className="text-[11px] font-mono text-ink-subtle tabular">
            ≈ ₹{stats.totalSavedInr.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <label className="block space-y-1.5 text-xs">
          <span className="font-medium text-ink-muted">Model tier</span>
          <select
            value={modelId}
            onChange={(e) => setModelId(e.target.value)}
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[13px] text-ink focus:border-brand focus:outline-none"
          >
            {MODELS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} (~${m.avgPer1kUsd}/1K blended)
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="font-medium text-ink-muted">Daily requests</span>
            <span className="font-mono tabular text-ink">{dailyCalls.toLocaleString()}</span>
          </div>
          <input
            type="range"
            min={20}
            max={5000}
            step={20}
            value={dailyCalls}
            onChange={(e) => setDailyCalls(Number(e.target.value))}
            className="w-full accent-[#ff5a1f]"
          />
        </label>

        <label className="block space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="font-medium text-ink-muted">Avg tokens / request</span>
            <span className="font-mono tabular text-ink">{avgTokens.toLocaleString()}</span>
          </div>
          <input
            type="range"
            min={300}
            max={8000}
            step={100}
            value={avgTokens}
            onChange={(e) => setAvgTokens(Number(e.target.value))}
            className="w-full accent-[#ff5a1f]"
          />
        </label>

        <label className="block space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="font-medium text-ink-muted">Runaway loops / month</span>
            <span className="font-mono tabular text-ink">{loopsPerMonth}</span>
          </div>
          <input
            type="range"
            min={0}
            max={15}
            step={1}
            value={loopsPerMonth}
            onChange={(e) => setLoopsPerMonth(Number(e.target.value))}
            className="w-full accent-[#ef4444]"
          />
        </label>
      </div>

      <div className="rounded-xl bg-subtle/70 border border-line divide-y divide-line text-xs">
        <div className="flex justify-between items-center px-3.5 py-2.5">
          <span className="text-ink-muted">Baseline API spend</span>
          <span className="font-mono tabular text-ink">${stats.monthlyBaseUsd.toFixed(0)}</span>
        </div>
        <div className="flex justify-between items-center px-3.5 py-2.5">
          <span className="text-ink-muted">Saved via token clamp (~22%)</span>
          <span className="font-mono tabular text-mint">+${stats.clampSavedUsd.toFixed(0)}</span>
        </div>
        <div className="flex justify-between items-center px-3.5 py-2.5">
          <span className="text-ink-muted">Blocked loops ({loopsPerMonth}×)</span>
          <span className="font-mono tabular text-brand">+${stats.loopSavedUsd.toFixed(0)}</span>
        </div>
        <div className="flex justify-between items-center px-3.5 py-2.5">
          <span className="font-medium text-ink">KillLatch cost</span>
          <span className="font-mono font-medium text-mint">$0</span>
        </div>
      </div>
    </section>
  );
}
