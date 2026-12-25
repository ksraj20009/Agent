"use client";

import { useState } from "react";
import Link from "next/link";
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
  KeyRound,
  DatabaseZap,
  GitBranch,
  ExternalLink,
  CopyPlus,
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
  onCloneClick,
}: {
  agent: AgentWithSpend;
  masterKillActive: boolean;
  onToggleKillSwitch: (agentId: string, next: boolean) => void;
  onSnippetClick: (agent: AgentWithSpend) => void;
  onEditClick: (agent: AgentWithSpend) => void;
  onDeleteClick: (agent: AgentWithSpend) => void;
  onResetSpend: (agentId: string) => void;
  onCloneClick?: (agentId: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const frozen = masterKillActive || agent.kill_switch;
  const dailyCap = Number(agent.daily_budget_usd);
  const dailySpent = Number(agent.today_spend_usd);
  const dailyPct = dailyCap > 0 ? Math.min(100, Math.round((dailySpent / dailyCap) * 100)) : 100;

  const hourlyCap = Number(agent.hourly_budget_usd ?? 2);
  const hourlySpent = Number(agent.hourly_spend_usd ?? 0);
  const hourlyPct = hourlyCap > 0 ? Math.min(100, Math.round((hourlySpent / hourlyCap) * 100)) : 100;
  const savedUsd = Number(agent.estimated_saved_usd ?? 0);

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
        frozen ? "glass-card-crimson" : "glass-card hover:border-brand/50"
      }`}
    >
      {/* Top Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider ${
                frozen
                  ? "bg-crimson/15 border-crimson/50 text-crimson"
                  : "bg-mint/12 border-mint/40 text-mint"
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
            <span className="rounded-md bg-subtle border border-line px-2 py-0.5 text-[10px] font-mono text-ink-muted">
              {PROVIDER_PRESETS[agent.provider]?.shortLabel ?? agent.provider}
            </span>
            {agent.prompt_injection_guard && (
              <span title="Prompt Injection Shield ON" className="rounded-md bg-brand/12 border border-brand/35 px-1.5 py-0.5 text-[10px] font-mono text-brand inline-flex items-center gap-0.5">
                <ShieldAlert className="w-2.5 h-2.5" aria-hidden="true" />
                INJ
              </span>
            )}
            {agent.secret_blocker !== false && (
              <span title="Secret Leak Blocker ON" className="rounded-md bg-brand/12 border border-brand/35 px-1.5 py-0.5 text-[10px] font-mono text-brand inline-flex items-center gap-0.5">
                <KeyRound className="w-2.5 h-2.5" aria-hidden="true" />
                SEC
              </span>
            )}
            {agent.pii_redaction && (
              <span title="PII Redaction ON" className="rounded-md bg-mint/12 border border-mint/35 px-1.5 py-0.5 text-[10px] font-mono text-mint inline-flex items-center gap-0.5">
                <EyeOff className="w-2.5 h-2.5" aria-hidden="true" />
                PII
              </span>
            )}
            {agent.response_cache_enabled && (
              <span title="Exact Response Cache ON" className="rounded-md bg-mint/12 border border-mint/35 px-1.5 py-0.5 text-[10px] font-mono text-mint inline-flex items-center gap-0.5">
                <DatabaseZap className="w-2.5 h-2.5" aria-hidden="true" />
                CACHE
              </span>
            )}
            {agent.fallback_provider && (
              <span title={`Fallback: ${agent.fallback_provider}`} className="rounded-md bg-subtle border border-line px-1.5 py-0.5 text-[10px] font-mono text-ink-muted inline-flex items-center gap-0.5">
                <GitBranch className="w-2.5 h-2.5" aria-hidden="true" />
                FB:{agent.fallback_provider}
              </span>
            )}
            {agent.shadow_mode && (
              <span className="rounded-md bg-amber/12 border border-amber/40 px-1.5 py-0.5 text-[10px] font-mono text-amber">
                SHADOW
              </span>
            )}
            {agent.deny_by_default && (
              <span className="rounded-md bg-crimson/12 border border-crimson/35 px-1.5 py-0.5 text-[10px] font-mono text-crimson">
                DENY-DEF
              </span>
            )}
          </div>

          <h3 className="text-base sm:text-lg font-bold text-ink truncate">
            {agent.name}
          </h3>
          {agent.description && (
            <p className="text-xs text-ink-muted line-clamp-2">{agent.description}</p>
          )}
        </div>

        <div className="flex flex-col items-center shrink-0">
          <TactileSwitch
            id={`kill-${agent.id}`}
            checked={agent.kill_switch}
            label={`Kill switch for ${agent.name}`}
            onChange={(next) => onToggleKillSwitch(agent.id, next)}
          />
          <span className="text-[9px] font-mono uppercase tracking-wider text-ink-subtle -mt-1">
            Kill
          </span>
        </div>
      </div>

      {/* Agent Key */}
      <div className="rounded-xl border border-line bg-subtle px-3 py-2 flex items-center justify-between gap-2">
        <code className="text-[11px] font-mono text-brand truncate">
          {agent.agent_key}
        </code>
        <div className="flex items-center gap-1 shrink-0">
          <Link
            href={`/trust/${agent.agent_key}`}
            title="Open Public Trust Page"
            aria-label={`Public Trust Page for ${agent.name}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-surface hover:bg-brand/12 text-ink-muted hover:text-brand transition"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={copyKey}
            aria-label={`Copy ID for ${agent.name}`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-surface hover:bg-brand/12 text-ink-muted hover:text-ink transition cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-mint" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Daily & Hourly Velocity Meters */}
      <div className="space-y-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono tabular">
            <span className="text-ink-muted">Daily Cap</span>
            <span className={dailyPct >= 90 ? "text-crimson font-bold" : "text-mint"}>
              {formatUsd(dailySpent)} / {formatUsd(dailyCap, dailyCap < 1 ? 3 : 2)}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-line overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                dailyPct >= 100
                  ? "bg-crimson"
                  : dailyPct >= 75
                  ? "bg-amber"
                  : "bg-gradient-to-r from-brand to-mint"
              }`}
              style={{ width: `${dailyPct}%` }}
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] font-mono tabular">
            <span className="text-ink-subtle">Hourly Velocity</span>
            <span className={hourlyPct >= 90 ? "text-crimson" : "text-brand"}>
              {formatUsd(hourlySpent)} / {formatUsd(hourlyCap, hourlyCap < 1 ? 3 : 2)}
            </span>
          </div>
          <div className="h-1 rounded-full bg-line overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                hourlyPct >= 100 ? "bg-crimson" : "bg-brand"
              }`}
              style={{ width: `${hourlyPct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between text-[10px] font-mono text-ink-subtle tabular pt-0.5">
          <span className="truncate">{agent.default_model}</span>
          <span className="shrink-0 ml-2 flex items-center gap-2">
            {savedUsd > 0 && <span className="text-mint">Saved {formatUsd(savedUsd, 3)}</span>}
            <span>{agent.max_rpm} RPM{agent.congestion_mode === "burst_grace" ? " (+25%)" : ""}</span>
          </span>
        </div>
      </div>

      {/* Blocked Tools Tags */}
      <div className="flex flex-wrap gap-1.5">
        {(agent.blocked_tools ?? []).slice(0, 4).map((tool) => (
          <span
            key={tool}
            className="rounded-md border border-amber/35 bg-amber/12 px-2 py-0.5 text-[10px] font-mono text-amber"
          >
            {tool}*
          </span>
        ))}
        {(agent.blocked_tools?.length ?? 0) > 4 && (
          <span className="rounded-md border border-line bg-subtle px-2 py-0.5 text-[10px] font-mono text-ink-subtle">
            +{agent.blocked_tools.length - 4}
          </span>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1.5 pt-2 border-t border-line mt-auto">
        <button
          type="button"
          onClick={() => onSnippetClick(agent)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl btn-orange px-3 py-2 text-xs font-bold cursor-pointer"
        >
          <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
          Connect
        </button>
        {onCloneClick && (
          <button
            type="button"
            onClick={() => onCloneClick(agent.id)}
            title="Clone agent guardrails"
            aria-label={`Clone ${agent.name}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-subtle hover:bg-elevated text-ink-muted hover:text-brand transition cursor-pointer"
          >
            <CopyPlus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={() => onResetSpend(agent.id)}
          title="Reset daily, hourly spend & rate limit"
          aria-label={`Reset spend for ${agent.name}`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-subtle hover:bg-elevated text-ink-muted hover:text-ink transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onEditClick(agent)}
          aria-label={`Edit ${agent.name}`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-subtle hover:bg-elevated text-ink-muted hover:text-ink transition cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onDeleteClick(agent)}
          aria-label={`Delete ${agent.name}`}
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-crimson/35 bg-crimson/12 hover:bg-crimson/20 text-crimson transition cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
