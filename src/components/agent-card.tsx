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
  const savedUsd = Number(agent.estimated_saved_usd ?? 0);

  const activeShields: string[] = [];
  if (agent.prompt_injection_guard) activeShields.push("Injection");
  if (agent.secret_blocker !== false) activeShields.push("Secrets");
  if (agent.pii_redaction) activeShields.push("PII");
  if (agent.response_cache_enabled) activeShields.push("Cache");
  if (agent.fallback_provider) activeShields.push(`Fallback: ${agent.fallback_provider}`);
  if (agent.shadow_mode) activeShields.push("Shadow");
  if (agent.deny_by_default) activeShields.push("Deny-default");

  const visibleShields = activeShields.slice(0, 3);
  const extraShieldCount = Math.max(0, activeShields.length - visibleShields.length);
  const blockedToolsCount = agent.blocked_tools?.length ?? 0;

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
      className={`rounded-xl border p-5 flex flex-col gap-4 transition ${
        frozen
          ? "border-crimson/40 bg-crimson/6"
          : "border-line bg-surface hover:border-[var(--ag-border-hover)]"
      }`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 text-[11px] font-medium">
            <span className={`inline-flex items-center gap-1.5 ${frozen ? "text-crimson" : "text-mint"}`}>
              <span
                className={`w-1.5 h-1.5 rounded-full ${frozen ? "bg-crimson" : "bg-mint"}`}
                aria-hidden="true"
              />
              {masterKillActive ? "Master halt" : agent.kill_switch ? "Paused" : "Live"}
            </span>
            <span className="text-ink-subtle">·</span>
            <span className="text-ink-muted truncate">
              {PROVIDER_PRESETS[agent.provider]?.shortLabel ?? agent.provider}
            </span>
          </div>
          <h3 className="text-[15px] font-semibold text-ink truncate">
            {agent.name}
          </h3>
          {agent.description && (
            <p className="text-xs text-ink-subtle line-clamp-1">{agent.description}</p>
          )}
        </div>

        <TactileSwitch
          id={`kill-${agent.id}`}
          checked={agent.kill_switch}
          label={`${agent.kill_switch ? "Resume" : "Freeze"} ${agent.name}`}
          onChange={(next) => onToggleKillSwitch(agent.id, next)}
        />
      </div>

      {/* Agent Key */}
      <div className="rounded-lg border border-line bg-subtle/70 px-3 py-1.5 flex items-center justify-between gap-2">
        <code className="text-[11px] font-mono text-ink-muted truncate">{agent.agent_key}</code>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={copyKey}
            aria-label={`Copy ID for ${agent.name}`}
            title="Copy agent key"
            className="inline-flex h-7 w-7 min-h-[28px] items-center justify-center rounded-md text-ink-subtle hover:text-ink hover:bg-surface transition cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-mint" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
          <Link
            href={`/trust/${agent.agent_key}`}
            title="Open public trust page"
            aria-label={`Public trust page for ${agent.name}`}
            className="inline-flex h-7 w-7 min-h-[28px] items-center justify-center rounded-md text-ink-subtle hover:text-ink hover:bg-surface transition"
          >
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Spend Meter */}
      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2 text-xs tabular">
          <span className="text-ink-subtle">Daily budget</span>
          <span className={`font-mono font-medium ${dailyPct >= 90 ? "text-crimson" : "text-ink"}`}>
            {formatUsd(dailySpent)}
            <span className="text-ink-subtle font-normal"> / {formatUsd(dailyCap, dailyCap < 1 ? 3 : 2)}</span>
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-subtle overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              dailyPct >= 100 ? "bg-crimson" : dailyPct >= 75 ? "bg-amber" : "bg-brand"
            }`}
            style={{ width: `${dailyPct}%` }}
          />
        </div>
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-ink-subtle tabular">
          <span className="truncate">{agent.default_model}</span>
          <span className="shrink-0">
            {agent.max_rpm} rpm · {formatUsd(hourlySpent)}/{formatUsd(hourlyCap, hourlyCap < 1 ? 3 : 2)} hr
          </span>
        </div>
      </div>

      {/* Quiet Shield Summary */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        {visibleShields.map((s) => (
          <span
            key={s}
            className="rounded-md border border-line bg-subtle/60 px-2 py-0.5 text-ink-muted"
          >
            {s}
          </span>
        ))}
        {extraShieldCount > 0 && (
          <span className="rounded-md px-1.5 py-0.5 text-ink-subtle">
            +{extraShieldCount}
          </span>
        )}
        {blockedToolsCount > 0 && (
          <span className="rounded-md border border-line bg-subtle/60 px-2 py-0.5 text-ink-subtle">
            {blockedToolsCount} held tool{blockedToolsCount === 1 ? "" : "s"}
          </span>
        )}
        {savedUsd > 0 && (
          <span className="ml-auto font-mono text-mint tabular">
            +{formatUsd(savedUsd, 2)} saved
          </span>
        )}
      </div>

      {/* Footer Actions */}
      <div className="flex items-center gap-1.5 pt-3 border-t border-line mt-auto">
        <button
          type="button"
          onClick={() => onSnippetClick(agent)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-line bg-canvas hover:border-brand/50 hover:text-ink px-3 py-1.5 text-xs font-medium text-ink transition cursor-pointer"
        >
          <Code2 className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
          Connect
        </button>
        {onCloneClick && (
          <button
            type="button"
            onClick={() => onCloneClick(agent.id)}
            title="Clone agent"
            aria-label={`Clone ${agent.name}`}
            className="inline-flex h-8 w-8 min-h-[32px] items-center justify-center rounded-lg text-ink-subtle hover:text-ink hover:bg-subtle transition cursor-pointer"
          >
            <CopyPlus className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
        <button
          type="button"
          onClick={() => onResetSpend(agent.id)}
          title="Reset spend & rate limits"
          aria-label={`Reset spend for ${agent.name}`}
          className="inline-flex h-8 w-8 min-h-[32px] items-center justify-center rounded-lg text-ink-subtle hover:text-ink hover:bg-subtle transition cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onEditClick(agent)}
          title="Edit agent"
          aria-label={`Edit ${agent.name}`}
          className="inline-flex h-8 w-8 min-h-[32px] items-center justify-center rounded-lg text-ink-subtle hover:text-ink hover:bg-subtle transition cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onDeleteClick(agent)}
          title="Delete agent"
          aria-label={`Delete ${agent.name}`}
          className="inline-flex h-8 w-8 min-h-[32px] items-center justify-center rounded-lg text-ink-subtle hover:text-crimson hover:bg-crimson/10 transition cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </article>
  );
}
