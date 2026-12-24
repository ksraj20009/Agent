"use client";

import { useMemo } from "react";
import { BarChart3, Gauge, Layers, ShieldAlert } from "lucide-react";
import {
  PROTOCOL_LABELS,
  type AgentWithSpend,
  type ProtocolId,
  type RequestLog,
} from "@/lib/types";
import { formatUsd } from "@/lib/pricing";

export function AnalyticsPanel({
  agents,
  logs,
}: {
  agents: AgentWithSpend[];
  logs: RequestLog[];
}) {
  const analytics = useMemo(() => {
    // 7-day buckets (UTC dates)
    const days: Array<{ key: string; label: string; allowed: number; blocked: number; spend: number }> = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
      const key = d.toISOString().slice(0, 10);
      days.push({
        key,
        label: d.toLocaleDateString(undefined, { month: "short", day: "numeric", timeZone: "UTC" }),
        allowed: 0,
        blocked: 0,
        spend: 0,
      });
    }
    const dayMap = new Map(days.map((d) => [d.key, d]));

    const byProtocol = new Map<ProtocolId, number>();
    const byRule = new Map<string, number>();
    const byAgentSpend = new Map<string, { name: string; spend: number; reqs: number }>();

    let totalLatency = 0;
    let latencyCount = 0;

    for (const log of logs) {
      const dateKey = log.created_at.slice(0, 10);
      const bucket = dayMap.get(dateKey);
      const isBlock = log.status === "BLOCKED" || log.status === "HELD_FOR_APPROVAL";
      if (bucket) {
        if (isBlock) bucket.blocked += 1;
        else bucket.allowed += 1;
        bucket.spend += Number(log.estimated_cost_usd ?? 0);
      }

      const proto = (log.protocol ?? "openai_chat") as ProtocolId;
      byProtocol.set(proto, (byProtocol.get(proto) ?? 0) + 1);

      if (log.rule_code) {
        byRule.set(log.rule_code, (byRule.get(log.rule_code) ?? 0) + 1);
      }

      const entry = byAgentSpend.get(log.agent_id) ?? { name: log.agent_name, spend: 0, reqs: 0 };
      entry.spend += Number(log.estimated_cost_usd ?? 0);
      entry.reqs += 1;
      byAgentSpend.set(log.agent_id, entry);

      if (log.latency_ms > 0) {
        totalLatency += log.latency_ms;
        latencyCount += 1;
      }
    }

    const maxBar = Math.max(1, ...days.map((d) => d.allowed + d.blocked));
    const totalHourlySpend = agents.reduce((sum, a) => sum + Number(a.hourly_spend_usd ?? 0), 0);
    const totalHourlyCap = agents.reduce((sum, a) => sum + Number(a.hourly_budget_usd ?? 0), 0);
    const totalDailySpend = agents.reduce((sum, a) => sum + Number(a.today_spend_usd ?? 0), 0);
    const totalDailyCap = agents.reduce((sum, a) => sum + Number(a.daily_budget_usd ?? 0), 0);

    return {
      days,
      maxBar,
      protocols: Array.from(byProtocol.entries()).sort((a, b) => b[1] - a[1]),
      rules: Array.from(byRule.entries()).sort((a, b) => b[1] - a[1]).slice(0, 6),
      agentSpend: Array.from(byAgentSpend.values()).sort((a, b) => b.spend - a.spend).slice(0, 6),
      avgLatencyMs: latencyCount > 0 ? Math.round(totalLatency / latencyCount) : 0,
      totalHourlySpend,
      totalHourlyCap,
      totalDailySpend,
      totalDailyCap,
    };
  }, [agents, logs]);

  const hourlyPct =
    analytics.totalHourlyCap > 0
      ? Math.min(100, Math.round((analytics.totalHourlySpend / analytics.totalHourlyCap) * 100))
      : 0;
  const dailyPct =
    analytics.totalDailyCap > 0
      ? Math.min(100, Math.round((analytics.totalDailySpend / analytics.totalDailyCap) * 100))
      : 0;

  return (
    <div className="space-y-5">
      {/* Congestion & Payment-Rate Velocity Cards */}
      <div className="grid md:grid-cols-3 gap-4">
        <div className="glass-card rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
            <span>Hourly Payment Velocity</span>
            <Gauge className="w-4 h-4 text-[#C2410C]" aria-hidden="true" />
          </div>
          <div className="font-mono text-2xl font-extrabold text-slate-900 tabular">
            {formatUsd(analytics.totalHourlySpend)}
            <span className="text-xs font-normal text-slate-500">
              {" "}/ {formatUsd(analytics.totalHourlyCap, 2)}/hr
            </span>
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full ${hourlyPct >= 90 ? "bg-crimson" : "bg-violet"}`}
              style={{ width: `${hourlyPct}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500">
            Prevents sudden spend spikes before agents reach their daily USD ceiling.
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
            <span>Daily Budget Utilization</span>
            <BarChart3 className="w-4 h-4 text-mint" aria-hidden="true" />
          </div>
          <div className="font-mono text-2xl font-extrabold text-mint tabular">
            {dailyPct}%
            <span className="text-xs font-normal text-slate-500">
              {" "}({formatUsd(analytics.totalDailySpend)} / {formatUsd(analytics.totalDailyCap, 2)})
            </span>
          </div>
          <div className="h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className={`h-full rounded-full ${
                dailyPct >= 90 ? "bg-crimson" : "bg-gradient-to-r from-violet to-mint"
              }`}
              style={{ width: `${dailyPct}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500">
            $0 AgentGate LLM markup — pure BYOK cost tracking.
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-slate-600">
            <span>Avg Firewall Latency</span>
            <Layers className="w-4 h-4 text-amber" aria-hidden="true" />
          </div>
          <div className="font-mono text-2xl font-extrabold text-slate-900 tabular">
            {analytics.avgLatencyMs} ms
          </div>
          <p className="text-[11px] text-slate-500">
            Includes atomic Postgres preflight check, injection scan, and logging across {logs.length} recent events.
          </p>
        </div>
      </div>

      {/* 7-Day Traffic & Threats Chart (Pure CSS/SVG) */}
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">7-Day Traffic &amp; Blocked Threats</h2>
            <p className="text-xs text-slate-600">Live rollup computed from your Supabase Action Ledger</p>
          </div>
          <div className="flex items-center gap-4 text-[11px] font-mono">
            <span className="inline-flex items-center gap-1.5 text-mint">
              <span className="h-2.5 w-2.5 rounded-sm bg-mint" /> Allowed / Other
            </span>
            <span className="inline-flex items-center gap-1.5 text-crimson">
              <span className="h-2.5 w-2.5 rounded-sm bg-crimson" /> Blocked / Held
            </span>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-44 pt-4">
          {analytics.days.map((day) => {
            const total = day.allowed + day.blocked;
            const allowH = Math.round((day.allowed / analytics.maxBar) * 100);
            const blockH = Math.round((day.blocked / analytics.maxBar) * 100);
            return (
              <div key={day.key} className="flex flex-col items-center justify-end h-full gap-1.5 min-w-0">
                <span className="text-[10px] font-mono text-slate-500 tabular">
                  {total > 0 ? total : ""}
                </span>
                <div className="w-full max-w-[42px] flex-1 flex flex-col justify-end gap-0.5 rounded-t-lg overflow-hidden bg-[#FFF8F2]">
                  {day.blocked > 0 && (
                    <div
                      title={`${day.blocked} blocked`}
                      className="w-full bg-crimson/90 rounded-t-sm transition-all"
                      style={{ height: `${Math.max(6, blockH)}%` }}
                    />
                  )}
                  {day.allowed > 0 && (
                    <div
                      title={`${day.allowed} allowed`}
                      className="w-full bg-mint/85 transition-all"
                      style={{ height: `${Math.max(6, allowH)}%` }}
                    />
                  )}
                </div>
                <span className="text-[9px] sm:text-[10px] font-mono text-slate-500 truncate max-w-full">
                  {day.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Breakdowns */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="glass-card rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Layers className="w-4 h-4 text-violet" aria-hidden="true" />
            Traffic by Protocol (Universal LLM)
          </h3>
          {analytics.protocols.length === 0 ? (
            <p className="text-xs text-slate-500">No traffic recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {analytics.protocols.map(([proto, count]) => {
                const pct = Math.max(4, Math.round((count / Math.max(1, logs.length)) * 100));
                return (
                  <div key={proto} className="space-y-1">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-slate-600">{PROTOCOL_LABELS[proto] ?? proto}</span>
                      <span className="text-slate-900 tabular">{count} ({pct}%)</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div className="h-full bg-violet rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-crimson" aria-hidden="true" />
            Top Triggered Firewall Rules
          </h3>
          {analytics.rules.length === 0 ? (
            <p className="text-xs text-slate-500">No firewall rules triggered yet.</p>
          ) : (
            <div className="space-y-2">
              {analytics.rules.map(([rule, count]) => (
                <div
                  key={rule}
                  className="flex items-center justify-between gap-2 rounded-xl border border-orange-100 bg-[#FFF8F2]/70 px-3 py-2 text-xs font-mono"
                >
                  <span className="text-red-300 truncate">{rule}</span>
                  <span className="rounded-md bg-red-100 border border-crimson/40 px-2 py-0.5 text-crimson font-bold tabular shrink-0">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
