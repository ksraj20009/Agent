"use client";

import { useState, useMemo } from "react";
import { Calculator, ShieldCheck } from "lucide-react";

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
    // Assume max_tokens clamp + prompt focus cuts wasted output tokens by ~22%
    const clampSavedUsd = monthlyBaseUsd * 0.22;
    // Each runaway retry loop fires ~180 calls before noticed without firewall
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
    <section className="glass-card-strong rounded-3xl p-5 sm:p-7 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase text-[#C2410C]">
            <Calculator className="w-3.5 h-3.5 text-[#FF5500]" />
            Interactive Savings Estimator (USD &amp; ₹ INR)
          </span>
          <h2 className="text-xl font-extrabold text-slate-950 mt-0.5">
            How Much Does AgentWall Protect Every Month?
          </h2>
        </div>
        <div className="rounded-2xl bg-[#FFF2E8] border-2 border-[#FFBA8C] px-4 py-2 text-right">
          <div className="text-[10px] font-mono font-bold uppercase text-[#C2410C]">Est. Protected / Mo</div>
          <div className="text-2xl font-black font-mono text-[#FF5500]">
            ₹{stats.totalSavedInr.toLocaleString()}
          </div>
          <div className="text-[11px] font-mono text-slate-600">
            (${stats.totalSavedUsd.toFixed(2)} USD)
          </div>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div className="space-y-4">
          <label className="block space-y-1.5 text-xs font-bold text-slate-700">
            <div className="flex justify-between">
              <span>Model Tier</span>
            </div>
            <select
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-semibold text-slate-900 focus:border-[#FF5500] focus:outline-none"
            >
              {MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} (~${m.avgPer1kUsd}/1K blended)
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1 text-xs font-bold text-slate-700">
            <div className="flex justify-between">
              <span>Daily Agent API Calls</span>
              <span className="font-mono text-[#FF5500]">{dailyCalls.toLocaleString()}/day</span>
            </div>
            <input
              type="range"
              min={20}
              max={5000}
              step={20}
              value={dailyCalls}
              onChange={(e) => setDailyCalls(Number(e.target.value))}
              className="w-full accent-[#FF5500]"
            />
          </label>

          <label className="block space-y-1 text-xs font-bold text-slate-700">
            <div className="flex justify-between">
              <span>Average Tokens / Call</span>
              <span className="font-mono text-[#FF5500]">{avgTokens.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min={300}
              max={8000}
              step={100}
              value={avgTokens}
              onChange={(e) => setAvgTokens(Number(e.target.value))}
              className="w-full accent-[#FF5500]"
            />
          </label>

          <label className="block space-y-1 text-xs font-bold text-slate-700">
            <div className="flex justify-between">
              <span>Runaway Loop Incidents / Month</span>
              <span className="font-mono text-red-600">{loopsPerMonth}</span>
            </div>
            <input
              type="range"
              min={0}
              max={15}
              step={1}
              value={loopsPerMonth}
              onChange={(e) => setLoopsPerMonth(Number(e.target.value))}
              className="w-full accent-[#DC2626]"
            />
          </label>
        </div>

        <div className="rounded-2xl border border-orange-200 bg-[#FFF8F2] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center border-b border-orange-100 pb-2">
              <span className="text-slate-600">Baseline Monthly API Spend</span>
              <span className="font-mono font-bold text-slate-900">
                ${stats.monthlyBaseUsd.toFixed(2)} (₹{Math.round(stats.monthlyBaseUsd * 84).toLocaleString()})
              </span>
            </div>
            <div className="flex justify-between items-center border-b border-orange-100 pb-2">
              <span className="text-slate-600">Saved via Token Clamp (~22%)</span>
              <span className="font-mono font-bold text-emerald-700">
                +${stats.clampSavedUsd.toFixed(2)} (₹{Math.round(stats.clampSavedUsd * 84).toLocaleString()})
              </span>
            </div>
            <div className="flex justify-between items-center border-b border-orange-100 pb-2">
              <span className="text-slate-600">Blocked Runaway Loops ({loopsPerMonth}×)</span>
              <span className="font-mono font-bold text-[#FF5500]">
                +${stats.loopSavedUsd.toFixed(2)} (₹{Math.round(stats.loopSavedUsd * 84).toLocaleString()})
              </span>
            </div>
            <div className="flex justify-between items-center pt-1">
              <span className="font-extrabold text-slate-900">AgentWall Hosting Cost</span>
              <span className="font-mono font-black text-emerald-700 text-sm">$0.00 / ₹0</span>
            </div>
          </div>

          <div className="rounded-xl bg-white border border-emerald-200 px-3 py-2 text-[11px] text-emerald-800 font-semibold flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>Assumes 180 calls per uncapped loop &amp; ₹84/USD reference rate.</span>
          </div>
        </div>
      </div>
    </section>
  );
}
