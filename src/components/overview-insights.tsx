"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  DatabaseZap,
  EyeOff,
  KeyRound,
  Search,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import type { Agent, AgentWithSpend, LogStatus, RequestLog } from "@/lib/types";
import { formatUsd } from "@/lib/pricing";

const STATUS_STYLE: Record<LogStatus, { label: string; cls: string }> = {
  ALLOWED: {
    label: "ALLOWED",
    cls: "bg-mint/12 border-mint/30 text-mint",
  },
  CACHED: {
    label: "CACHED",
    cls: "bg-sky-500/12 border-sky-500/30 text-sky-500",
  },
  BLOCKED: {
    label: "BLOCKED",
    cls: "bg-crimson/12 border-crimson/35 text-crimson",
  },
  HELD_FOR_APPROVAL: {
    label: "HELD",
    cls: "bg-amber/12 border-amber/35 text-amber",
  },
  UPSTREAM_ERROR: {
    label: "ERROR",
    cls: "bg-subtle border-line text-ink-muted",
  },
};

function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function buildTrendSeries(logs: RequestLog[], days: 7 | 30) {
  const buckets = new Map<string, { label: string; total: number; blocked: number }>();
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
    buckets.set(key, { label, total: 0, blocked: 0 });
  }
  for (const log of logs) {
    const key = (log.created_at ?? "").slice(0, 10);
    const entry = buckets.get(key);
    if (!entry) continue;
    entry.total += 1;
    if (log.status === "BLOCKED" || log.status === "HELD_FOR_APPROVAL") {
      entry.blocked += 1;
    }
  }
  return Array.from(buckets.values());
}

function ActivityTrendSvg({ logs, days }: { logs: RequestLog[]; days: 7 | 30 }) {
  const series = useMemo(() => buildTrendSeries(logs, days), [logs, days]);
  const maxVal = Math.max(4, ...series.map((d) => d.total));
  const width = 640;
  const height = 196;
  const padX = 24;
  const padTop = 16;
  const padBottom = 30;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;

  const toX = (i: number) =>
    series.length <= 1 ? padX + chartW / 2 : padX + (i / (series.length - 1)) * chartW;
  const toY = (v: number) => padTop + chartH - (v / maxVal) * chartH;

  const totalPath = series
    .map((p, i) => `${i === 0 ? "M" : "L"} ${toX(i).toFixed(1)} ${toY(p.total).toFixed(1)}`)
    .join(" ");
  const blockedPath = series
    .map((p, i) => `${i === 0 ? "M" : "L"} ${toX(i).toFixed(1)} ${toY(p.blocked).toFixed(1)}`)
    .join(" ");

  const labelIndices =
    days === 7
      ? series.map((_, i) => i)
      : [0, Math.floor((days - 1) * 0.25), Math.floor((days - 1) * 0.5), Math.floor((days - 1) * 0.75), days - 1];

  const hasActivity = series.some((d) => d.total > 0);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4 text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-brand" aria-hidden="true" />
            Requests
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-ink-subtle" aria-hidden="true" />
            Blocked / Held
          </span>
        </div>
        {!hasActivity && (
          <span className="text-[11px] text-ink-subtle">No requests recorded in this window</span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${days}-day requests and blocked threats trend`}
        className="w-full h-[184px] overflow-visible"
      >
        {[0, 0.5, 1].map((t) => {
          const y = padTop + chartH * t;
          return (
            <line
              key={t}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="var(--ag-border)"
              strokeDasharray="3 4"
            />
          );
        })}

        <path
          d={blockedPath}
          fill="none"
          stroke="var(--ag-ink-subtle)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={0.75}
        />
        <path
          d={totalPath}
          fill="none"
          stroke="var(--ag-orange)"
          strokeWidth="2.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {days === 7 &&
          series.map((p, i) => (
            <g key={p.label}>
              <circle cx={toX(i)} cy={toY(p.total)} r="3" fill="var(--ag-surface)" stroke="var(--ag-orange)" strokeWidth="2" />
            </g>
          ))}

        {labelIndices.map((idx) => (
          <text
            key={series[idx]?.label ?? idx}
            x={toX(idx)}
            y={height - 8}
            textAnchor={idx === 0 ? "start" : idx === series.length - 1 ? "end" : "middle"}
            fill="var(--ag-ink-subtle)"
            fontSize="11"
            fontFamily="var(--font-mono)"
          >
            {series[idx]?.label}
          </text>
        ))}
      </svg>
    </div>
  );
}

const QUICK_SHIELDS: Array<{
  key: "pii_redaction" | "secret_blocker" | "prompt_injection_guard" | "response_cache_enabled";
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: "pii_redaction",
    label: "PII Redactor",
    desc: "Mask emails, phones & cards",
    icon: EyeOff,
  },
  {
    key: "secret_blocker",
    label: "Secret Blocker",
    desc: "Block leaked API keys & tokens",
    icon: KeyRound,
  },
  {
    key: "prompt_injection_guard",
    label: "Injection Guard",
    desc: "Stop prompt overrides & Base64",
    icon: ShieldAlert,
  },
  {
    key: "response_cache_enabled",
    label: "Exact Cache",
    desc: "Serve repeats at $0 token cost",
    icon: DatabaseZap,
  },
];

export function OverviewInsights({
  agents,
  logs,
  onToggleShield,
  onOpenLedger,
}: {
  agents: AgentWithSpend[];
  logs: RequestLog[];
  onToggleShield: (agentId: string, field: keyof Agent, next: boolean) => Promise<void>;
  onOpenLedger: () => void;
}) {
  const [panelMode, setPanelMode] = useState<"feed" | "7d" | "30d">("feed");
  const [query, setQuery] = useState("");
  const [selectedAgentId, setSelectedAgentId] = useState<string>("");
  const [busyShield, setBusyShield] = useState<string | null>(null);

  const activeAgent = useMemo(
    () => agents.find((a) => a.id === selectedAgentId) ?? agents[0] ?? null,
    [agents, selectedAgentId]
  );

  const recentLogs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs
      .filter(
        (l) =>
          !q ||
          l.agent_name.toLowerCase().includes(q) ||
          (l.rule_code ?? "").toLowerCase().includes(q) ||
          l.status.toLowerCase().includes(q) ||
          l.model.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [logs, query]);

  const activeShieldCount = activeAgent
    ? QUICK_SHIELDS.filter((s) =>
        s.key === "secret_blocker" || s.key === "prompt_injection_guard"
          ? activeAgent[s.key] !== false
          : Boolean(activeAgent[s.key])
      ).length
    : 0;

  async function handleToggle(field: keyof Agent, next: boolean) {
    if (!activeAgent) return;
    setBusyShield(String(field));
    try {
      await onToggleShield(activeAgent.id, field, next);
    } finally {
      setBusyShield(null);
    }
  }

  return (
    <section
      aria-label="Live activity and quick shields"
      className="grid lg:grid-cols-3 gap-4 items-stretch"
    >
      {/* 2/3 Bento: Live Proxy Activity OR 7d/30d Trend Chart */}
      <div className="lg:col-span-2 rounded-2xl border border-line bg-surface p-5 flex flex-col gap-4 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            {panelMode === "feed" ? (
              <Activity className="w-4 h-4 text-brand shrink-0" aria-hidden="true" />
            ) : (
              <TrendingUp className="w-4 h-4 text-brand shrink-0" aria-hidden="true" />
            )}
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-ink truncate">
                {panelMode === "feed" ? "Live proxy activity" : "Requests & blocked trend"}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {panelMode === "feed" && logs.length > 0 && (
              <div className="hidden sm:flex items-center relative">
                <Search className="w-3.5 h-3.5 text-ink-subtle absolute left-2.5 pointer-events-none" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Filter…"
                  aria-label="Filter recent activity"
                  className="w-36 rounded-lg border border-line bg-canvas pl-8 pr-2.5 py-1 text-xs text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none min-h-[30px]"
                />
              </div>
            )}

            <div className="inline-flex rounded-lg border border-line bg-subtle p-0.5 text-[11px] font-medium">
              {(
                [
                  { id: "feed", label: "Feed" },
                  { id: "7d", label: "7d" },
                  { id: "30d", label: "30d" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPanelMode(m.id)}
                  className={`rounded-md px-2.5 py-1 min-h-[26px] transition cursor-pointer ${
                    panelMode === m.id
                      ? "bg-surface text-ink border border-line"
                      : "text-ink-muted hover:text-ink border border-transparent"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {panelMode === "feed" ? (
          recentLogs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-subtle/40 px-4 py-10 text-center gap-2">
              <Activity className="w-5 h-5 text-ink-subtle" aria-hidden="true" />
              <p className="text-xs font-medium text-ink">No proxy events yet</p>
              <p className="text-[11px] text-ink-subtle max-w-xs">
                Route a request through <code className="font-mono text-ink-muted">/api/v1</code> or run a test inside Lab &amp; Tools.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto -mx-5 px-5">
              <table className="w-full text-left text-xs border-collapse min-w-[520px]">
                <thead>
                  <tr className="border-b border-line text-[11px] font-medium text-ink-subtle">
                    <th className="py-2 pr-3 font-medium">Agent</th>
                    <th className="py-2 pr-3 font-medium">Rule / Model</th>
                    <th className="py-2 pr-3 font-medium">Status</th>
                    <th className="py-2 pr-3 font-medium text-right">Latency</th>
                    <th className="py-2 pr-3 font-medium text-right">Cost</th>
                    <th className="py-2 font-medium text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {recentLogs.map((row) => {
                    const badge = STATUS_STYLE[row.status] ?? STATUS_STYLE.ALLOWED;
                    return (
                      <tr key={row.id} className="hover:bg-subtle/40 transition">
                        <td className="py-2.5 pr-3 font-medium text-ink truncate max-w-[140px]">
                          {row.agent_name}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-[11px] text-ink-muted truncate max-w-[170px]">
                          {row.rule_code ?? row.model}
                        </td>
                        <td className="py-2.5 pr-3 whitespace-nowrap">
                          <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-mono font-semibold ${badge.cls}`}>
                            {badge.label}
                            {row.status === "BLOCKED" ? ` ${row.http_status}` : ""}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular text-ink-muted">
                          {row.latency_ms}ms
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono tabular text-ink">
                          {formatUsd(Number(row.estimated_cost_usd ?? 0))}
                        </td>
                        <td className="py-2.5 text-right font-mono tabular text-ink-subtle whitespace-nowrap">
                          {formatClock(row.created_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : (
          <div className="flex-1 flex flex-col justify-center pt-1">
            <ActivityTrendSvg logs={logs} days={panelMode === "7d" ? 7 : 30} />
          </div>
        )}

        <div className="mt-auto pt-2 border-t border-line flex items-center justify-between text-[11px] text-ink-subtle">
          <span>Showing {panelMode === "feed" ? `latest ${recentLogs.length} event${recentLogs.length === 1 ? "" : "s"}` : `${panelMode} rolling window`}</span>
          <button
            type="button"
            onClick={onOpenLedger}
            className="inline-flex items-center gap-1 font-medium text-ink-muted hover:text-brand transition cursor-pointer min-h-0"
          >
            View full ledger
            <ArrowRight className="w-3 h-3" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 1/3 Bento: Active Shields Quick-Toggle Panel */}
      <div className="rounded-2xl border border-line bg-surface p-5 flex flex-col gap-3 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-brand shrink-0" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-ink">Active shields</h2>
            </div>
            <p className="text-[11px] text-ink-subtle tabular">
              {activeAgent ? `${activeShieldCount} of 4 enabled` : "No agent selected"}
            </p>
          </div>
          {agents.length > 1 && (
            <select
              value={activeAgent?.id ?? ""}
              onChange={(e) => setSelectedAgentId(e.target.value)}
              aria-label="Select agent for quick shield toggles"
              className="rounded-lg border border-line bg-canvas px-2 py-1 text-[11px] font-medium text-ink max-w-[130px] truncate min-h-[30px]"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {!activeAgent ? (
          <div className="flex-1 flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-subtle/40 px-4 py-8 text-center gap-1.5">
            <p className="text-xs font-medium text-ink">Create an agent first</p>
            <p className="text-[11px] text-ink-subtle">
              Quick shield toggles appear here for instant live control.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-line -mx-5 px-5 flex-1 flex flex-col justify-center">
            {QUICK_SHIELDS.map((s) => {
              const Icon = s.icon;
              const checked =
                s.key === "secret_blocker" || s.key === "prompt_injection_guard"
                  ? activeAgent[s.key] !== false
                  : Boolean(activeAgent[s.key]);
              return (
                <label
                  key={s.key}
                  className="py-2.5 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg border border-line bg-subtle flex items-center justify-center text-ink-muted shrink-0 mt-0.5">
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-ink truncate">{s.label}</div>
                      <div className="text-[11px] text-ink-subtle truncate">{s.desc}</div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={busyShield === s.key}
                    onChange={(e) => void handleToggle(s.key, e.target.checked)}
                    aria-label={`${s.label} for ${activeAgent.name}`}
                    className="ag-switch ag-switch-mint"
                  />
                </label>
              );
            })}
          </div>
        )}

        <div className="pt-2 border-t border-line flex items-center justify-between text-[11px]">
          <span className="text-ink-subtle truncate">
            {activeAgent ? activeAgent.name : "Synced with Postgres"}
          </span>
          <Link href="/security" className="font-medium text-ink-muted hover:text-brand transition shrink-0">
            All rules →
          </Link>
        </div>
      </div>
    </section>
  );
}
