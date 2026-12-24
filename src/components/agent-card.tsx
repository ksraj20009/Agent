"use client";

import { useState } from "react";
import {
  Copy,
  Check,
  Code2,
  Pencil,
  Trash2,
  RotateCcw,
  ShieldCheck,
  OctagonAlert,
  EyeOff,
  ShieldAlert,
} from "lucide-react";
import type { AgentWithSpend } from "@/lib/types";
import { PROVIDER_PRESETS } from "@/lib/providers";
import { formatUsd } from "@/lib/pricing";
import { TactileSwitch } from "./tactile-switch";

export function AgentCard({
  agent,
  masterKillActive,
  onToggleKillSwitch,
  onSnippetClick,
  onEditClick,
  onDeleteClick,
  onResetSpend,
}: {
  agent: AgentWithSpend;
  masterKillActive: boolean;
  onToggleKillSwitch: (agentId: string, next: boolean) => void;
  onSnippetClick: (agent: AgentWithSpend) => void;
  onEditClick: (agent: AgentWithSpend) => void;
  onDeleteClick: (agent: AgentWithSpend) => void;
  onResetSpend: (agentId: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const frozen = masterKillActive || agent.kill_switch;
  const dailyCap = Number(agent.daily_budget_usd);
  const dailySpent = Number(agent.today_spend_usd);
  const dailyPct = dailyCap > 0 ? Math.min(100, Math.round((dailySpent / dailyCap) * 100)) : 100;

  const hourlyCap = Number(agent.hourly_budget_usd ?? 2);
  const hourlySpent = Number(agent.hourly_spend_usd ?? 0);
  const hourlyPct = hourlyCap > 0 ? Math.min(100, Math.round((hourlySpent / hourlyCap) * 100)) : 100;

  async function copyKey() {
    try {
      await navigator.clipboard.writeText(agent.agent_key);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Safe no-op
    }
  }

  return (
    <article
      className={`rounded-2xl p-4 sm:p-5 flex flex-col gap-3.5 transition ${
        frozen ? "glass-card-crimson" : "glass-card hover:border-violet/45"
      }`}
    >
      {/* Top Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider ${
                frozen
                  ? "bg-red-100 border-red-300 text-crimson"
                  : "bg-emerald-50 border-emerald-300 text-mint"
              }`}
            >
              {frozen ? (
                <OctagonAlert className="w-3 h-3" aria-hidden="true" />
              ) : (
                <ShieldCheck className="w-3 h-3" aria-hidden="true" />
              )}
              {masterKillActive
                ? "MASTER HALT"
                : agent.kill_switch
                ? "KILLED"
                : "LIVE"}
            </span>
            <span className="rounded-md bg-orange-50 border border-orange-100 px-2 py-0.5 text-[10px] font-mono text-slate-600">
              {PROVIDER_PRESETS[agent.provider]?.shortLabel ?? agent.provider}
            </span>
            {agent.prompt_injection_guard && (
              <span title="Prompt Injection Shield ON" className="rounded-md bg-[#FFF2E8] border border-[#FFBA8C] px-1.5 py-0.5 text-[10px] font-mono text-[#C2410C] inline-flex items-center gap-0.5">
                <ShieldAlert className="w-2.5 h-2.5" aria-hidden="true" />
                INJ
              </span>
            )}
            {agent.pii_redaction && (
              <span title="PII Redaction ON" className="rounded-md bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-mono text-mint inline-flex items-center gap-0.5">
                <EyeOff className="w-2.5 h-2.5" aria-hidden="true" />
                PII
              </span>
            )}
          </div>

          <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
            {agent.name}
          </h3>
          {agent.description && (
            <p className="text-xs text-slate-600 line-clamp-2">{agent.description}</p>
          )}
        </div>

        <div className="flex flex-col items-center shrink-0">
          <TactileSwitch
            id={`kill-${agent.id}`}
            checked={agent.kill_switch}
            label={`Kill switch for ${agent.name}`}
            onChange={(next) => onToggleKillSwitch(agent.id, next)}
          />
          <span className="text-[9px] font-mono uppercase tracking-wider text-slate-500 -mt-1">
            Kill
          </span>
        </div>
      </div>

      {/* Agent Key */}
      <div className="rounded-xl border border-orange-100 bg-[#FFF8F2] px-3 py-2 flex items-center justify-between gap-2">
        <code className="text-[11px] font-mono text-[#C2410C] truncate">
          {agent.agent_key}
        </code>
        <button
          type="button"
          onClick={copyKey}
          aria-label={`Copy ID for ${agent.name}`}
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 hover:bg-orange-50 text-slate-600 hover:text-slate-900 transition cursor-pointer"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-mint" aria-hidden="true" />
          ) : (
            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Daily & Hourly Velocity Meters */}
      <div className="space-y-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono tabular">
            <span className="text-slate-600">Daily Cap</span>
            <span className={dailyPct >= 90 ? "text-crimson font-bold" : "text-mint"}>
              {formatUsd(dailySpent)} / {formatUsd(dailyCap, dailyCap < 1 ? 3 : 2)}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                dailyPct >= 100
                  ? "bg-crimson"
                  : dailyPct >= 75
                  ? "bg-amber"
                  : "bg-gradient-to-r from-violet to-mint"
              }`}
              style={{ width: `${dailyPct}%` }}
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono tabular">
            <span className="text-slate-500">Hourly Velocity</span>
            <span className={hourlyPct >= 90 ? "text-crimson" : "text-[#C2410C]"}>
              {formatUsd(hourlySpent)} / {formatUsd(hourlyCap, hourlyCap < 1 ? 3 : 2)}
            </span>
          </div>
          <div className="h-1 rounded-full bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                hourlyPct >= 100 ? "bg-crimson" : "bg-violet"
              }`}
              style={{ width: `${hourlyPct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 tabular pt-0.5">
          <span className="truncate">{agent.default_model}</span>
          <span className="shrink-0 ml-2">
            {agent.max_rpm} RPM{agent.congestion_mode === "burst_grace" ? " (+25%)" : ""}
          </span>
        </div>
      </div>

      {/* Blocked Tools Tags */}
      <div className="flex flex-wrap gap-1.5">
        {(agent.blocked_tools ?? []).slice(0, 4).map((tool) => (
          <span
            key={tool}
            className="rounded-md border border-amber/30 bg-amber-50 px-2 py-0.5 text-[10px] font-mono text-amber"
          >
            {tool}*
          </span>
        ))}
        {(agent.blocked_tools?.length ?? 0) > 4 && (
          <span className="rounded-md border border-orange-100 bg-slate-50 px-2 py-0.5 text-[10px] font-mono text-slate-500">
            +{agent.blocked_tools.length - 4}
          </span>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 pt-2 border-t border-orange-100 mt-auto">
        <button
          type="button"
          onClick={() => onSnippetClick(agent)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-violet hover:bg-violet-hover px-3 py-2 text-xs font-semibold text-white transition cursor-pointer"
        >
          <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
          Connect
        </button>
        <button
          type="button"
          onClick={() => onResetSpend(agent.id)}
          title="Reset daily, hourly spend & rate limit"
          aria-label={`Reset spend for ${agent.name}`}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-orange-100 bg-slate-50 hover:bg-orange-50 text-slate-600 hover:text-slate-900 transition cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onEditClick(agent)}
          aria-label={`Edit ${agent.name}`}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-orange-100 bg-slate-50 hover:bg-orange-50 text-slate-600 hover:text-slate-900 transition cursor-pointer"
        >
          <Pencil className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onDeleteClick(agent)}
          aria-label={`Delete ${agent.name}`}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-crimson transition cursor-pointer"
        >
          <Trash2 className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
