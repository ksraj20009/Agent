"use client";

import { Fragment, useState, useMemo } from "react";
import {
  ChevronDown,
  ChevronUp,
  Search,
  RefreshCw,
  Activity,
  Download,
  Share2,
  ShieldPlus,
  CheckCircle2,
} from "lucide-react";
import { PROTOCOL_LABELS, type LogStatus, type ProtocolId, type RequestLog } from "@/lib/types";
import { formatUsd } from "@/lib/pricing";

const STATUS_BADGE: Record<LogStatus, { label: string; cls: string }> = {
  ALLOWED: {
    label: "ALLOWED",
    cls: "bg-mint/12 border-mint/40 text-mint",
  },
  CACHED: {
    label: "CACHED",
    cls: "bg-brand/15 border-brand/45 text-brand",
  },
  BLOCKED: {
    label: "BLOCKED",
    cls: "bg-crimson/12 border-crimson/45 text-crimson",
  },
  HELD_FOR_APPROVAL: {
    label: "HELD",
    cls: "bg-amber/12 border-amber/45 text-amber",
  },
  UPSTREAM_ERROR: {
    label: "ERROR",
    cls: "bg-subtle border-line text-ink-muted",
  },
};

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function csvCell(value: unknown): string {
  const raw = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadShareCatchCard(row: RequestLog) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Obsidian background
  const grad = ctx.createLinearGradient(0, 0, 1200, 630);
  grad.addColorStop(0, "#0B0D12");
  grad.addColorStop(0.65, "#141821");
  grad.addColorStop(1, "#2A1208");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1200, 630);

  // Orange bottom bar & subtle frame
  ctx.fillStyle = "#FF5A1F";
  ctx.fillRect(0, 616, 1200, 14);
  ctx.strokeStyle = "#232936";
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, 1104, 534);

  // Header brand
  ctx.fillStyle = "#FF5A1F";
  ctx.beginPath();
  ctx.roundRect(78, 78, 52, 52, 12);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "900 28px Inter, system-ui, sans-serif";
  ctx.fillText("A", 94, 114);
  ctx.font = "900 30px Inter, system-ui, sans-serif";
  ctx.fillText("Agent", 146, 114);
  ctx.fillStyle = "#FF5A1F";
  ctx.fillText("Gate", 238, 114);

  // Pill badge
  const isBlocked = row.status === "BLOCKED" || row.status === "HELD_FOR_APPROVAL";
  ctx.fillStyle = isBlocked ? "rgba(239,68,68,0.18)" : "rgba(16,185,129,0.18)";
  ctx.strokeStyle = isBlocked ? "#EF4444" : "#10B981";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(870, 82, 248, 44, 22);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = isBlocked ? "#FCA5A5" : "#6EE7B7";
  ctx.font = "800 17px monospace";
  ctx.fillText(`HTTP ${row.http_status} · ${row.status.replace("_FOR_APPROVAL", "")}`, 894, 110);

  // Headline
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "900 54px Inter, system-ui, sans-serif";
  ctx.fillText(isBlocked ? "THREAT CAUGHT & BLOCKED" : row.status === "CACHED" ? "100% TOKENS SAVED (CACHE)" : "REQUEST PROTECTED", 78, 232);

  ctx.fillStyle = "#FF5A1F";
  ctx.font = "700 28px monospace";
  ctx.fillText((row.rule_code || `AGENTGATE_${row.status}`).slice(0, 44), 78, 286);

  // Metrics boxes
  const stats = [
    { label: "AGENT", val: row.agent_name.slice(0, 18) },
    { label: "MODEL", val: row.model.slice(0, 18) },
    { label: "LATENCY", val: `${row.latency_ms} ms` },
    { label: "COST TRACKED", val: formatUsd(Number(row.estimated_cost_usd)) },
  ];
  stats.forEach((st, idx) => {
    const x = 78 + idx * 266;
    ctx.fillStyle = "#0F131B";
    ctx.strokeStyle = "#232936";
    ctx.beginPath();
    ctx.roundRect(x, 348, 246, 128, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#6B7280";
    ctx.font = "700 15px monospace";
    ctx.fillText(st.label, x + 22, 390);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 24px monospace";
    ctx.fillText(st.val, x + 22, 436);
  });

  // Footer
  ctx.fillStyle = "#9CA3AF";
  ctx.font = "600 18px monospace";
  ctx.fillText("X-Protected-By: KillLatch-Firewall  ·  $0 Free Forever  ·  BYOK Zero-Key-Storage", 78, 542);

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = `agentgate-catch-${row.id.slice(0, 8)}.png`;
  link.click();
}

export function LedgerTable({
  logs,
  refreshing,
  onRefresh,
  onNotify,
}: {
  logs: RequestLog[];
  refreshing: boolean;
  onRefresh: () => void;
  onNotify?: (kind: "mint" | "crimson", msg: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<"ALL" | LogStatus>("ALL");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [ruleAddedId, setRuleAddedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((row) => {
      if (statusFilter !== "ALL" && row.status !== statusFilter) return false;
      if (!q) return true;
      return (
        row.agent_name.toLowerCase().includes(q) ||
        row.model.toLowerCase().includes(q) ||
        (row.protocol ?? "").toLowerCase().includes(q) ||
        (row.rule_code ?? "").toLowerCase().includes(q) ||
        row.status.toLowerCase().includes(q)
      );
    });
  }, [logs, statusFilter, query]);

  async function turnIntoRule(row: RequestLog) {
    const preview =
      String(row.request_summary?.excerpt ?? row.request_summary?.matched_tool ?? row.request_summary?.last_message_preview ?? "")
        .trim()
        .slice(0, 80);
    const pattern = preview.length >= 3 ? preview : row.rule_code ?? row.model;
    try {
      const res = await fetch("/api/rules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agent_id: row.agent_id || null,
          name: `Auto-Rule from ${row.agent_name}`.slice(0, 80),
          pattern,
          action: "BLOCK",
          is_regex: false,
          enabled: true,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error ?? "Failed to create rule");
      }
      setRuleAddedId(row.id);
      onNotify?.("mint", `Created custom BLOCK rule "${pattern.slice(0, 28)}" in Supabase.`);
    } catch (err) {
      onNotify?.("crimson", err instanceof Error ? err.message : "Could not save rule.");
    }
  }

  function exportCsv() {
    const headers = [
      "timestamp", "agent_name", "protocol", "model", "provider", "status",
      "rule_code", "http_status", "prompt_tokens", "completion_tokens",
      "total_tokens", "estimated_cost_usd", "latency_ms",
    ];
    const lines = [
      headers.join(","),
      ...filtered.map((row) =>
        [
          row.created_at, row.agent_name, row.protocol ?? "openai_chat", row.model,
          row.provider, row.status, row.rule_code ?? "", row.http_status,
          row.prompt_tokens, row.completion_tokens, row.total_tokens,
          row.estimated_cost_usd, row.latency_ms,
        ].map(csvCell).join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `agentgate-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `agentgate-ledger-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto ag-tablist pb-1">
          {(
            [
              { id: "ALL", label: "All" },
              { id: "ALLOWED", label: "Allowed" },
              { id: "CACHED", label: "Cached" },
              { id: "BLOCKED", label: "Blocked" },
              { id: "HELD_FOR_APPROVAL", label: "Held" },
              { id: "UPSTREAM_ERROR", label: "Errors" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStatusFilter(item.id)}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                statusFilter === item.id
                  ? "btn-orange border-brand"
                  : "bg-subtle border-line text-ink-muted hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-56">
            <Search className="w-3.5 h-3.5 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search agent, model, rule..."
              aria-label="Filter action ledger"
              className="w-full rounded-xl border border-line bg-subtle pl-9 pr-3 py-2 text-xs text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
            />
          </div>
          <button type="button" onClick={exportCsv} disabled={filtered.length === 0} className="inline-flex h-10 items-center gap-1.5 shrink-0 rounded-xl border border-line bg-surface hover:bg-elevated disabled:opacity-40 px-3 text-xs font-semibold text-ink-muted cursor-pointer">
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">CSV</span>
          </button>
          <button type="button" onClick={exportJson} disabled={filtered.length === 0} className="hidden sm:inline-flex h-10 items-center shrink-0 rounded-xl border border-line bg-surface hover:bg-elevated disabled:opacity-40 px-3 text-xs font-mono font-semibold text-ink-muted cursor-pointer">
            JSON
          </button>
          <button type="button" onClick={onRefresh} disabled={refreshing} aria-label="Refresh ledger" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface hover:bg-elevated text-ink-muted cursor-pointer">
            <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin text-brand" : ""}`} aria-hidden="true" />
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center space-y-2">
          <Activity className="w-8 h-8 text-ink-subtle mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-ink">No ledger entries match</p>
          <p className="text-xs text-ink-muted max-w-md mx-auto">
            Send a request through <code className="font-mono">/api/v1/chat/completions</code> or open the Test tab to watch live telemetry stream here.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile card layout */}
          <div className="md:hidden space-y-2.5">
            {filtered.map((row) => {
              const badge = STATUS_BADGE[row.status];
              const isOpen = expandedId === row.id;
              return (
                <article key={row.id} className="glass-card rounded-2xl overflow-hidden">
                  <button type="button" aria-expanded={isOpen} onClick={() => setExpandedId(isOpen ? null : row.id)} className="w-full p-4 text-left space-y-2 cursor-pointer">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-mono font-bold tracking-wider ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <span className="font-mono text-[11px] text-ink-subtle tabular">
                        {formatTime(row.created_at)} · HTTP {row.http_status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-ink truncate">{row.agent_name}</div>
                        <div className="text-xs font-mono text-ink-muted truncate">{row.model}{row.rule_code ? ` · ${row.rule_code}` : ""}</div>
                      </div>
                      {isOpen ? <ChevronUp className="w-4 h-4 text-ink-muted shrink-0" /> : <ChevronDown className="w-4 h-4 text-ink-muted shrink-0" />}
                    </div>
                    <div className="flex items-center gap-4 pt-1 text-[11px] font-mono tabular text-ink-muted">
                      <span>{row.total_tokens.toLocaleString()} tok</span>
                      <span className="text-mint">{formatUsd(Number(row.estimated_cost_usd))}</span>
                      <span>{row.latency_ms} ms</span>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-line terminal-box p-3.5 space-y-2.5">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" onClick={() => downloadShareCatchCard(row)} className="inline-flex items-center gap-1.5 rounded-lg btn-orange px-3 py-1.5 text-[11px] font-bold cursor-pointer">
                          <Share2 className="w-3 h-3" /> Share Catch PNG
                        </button>
                        <button type="button" onClick={() => turnIntoRule(row)} className="inline-flex items-center gap-1.5 rounded-lg border border-brand/40 bg-brand/15 px-3 py-1.5 text-[11px] font-bold text-brand cursor-pointer">
                          {ruleAddedId === row.id ? <CheckCircle2 className="w-3 h-3 text-mint" /> : <ShieldPlus className="w-3 h-3" />}
                          {ruleAddedId === row.id ? "Rule Saved" : "1-Click Turn Into Rule"}
                        </button>
                      </div>
                      <pre className="text-[11px] font-mono text-zinc-100 overflow-x-auto max-h-36"><code>{JSON.stringify(row.request_summary, null, 2)}</code></pre>
                      <pre className="text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-36"><code>{JSON.stringify(row.response_summary, null, 2)}</code></pre>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block glass-card rounded-2xl overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-line bg-subtle text-[11px] font-mono uppercase tracking-wider text-ink-subtle">
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Agent</th>
                  <th className="py-3 px-4">Model</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Rule / HTTP</th>
                  <th className="py-3 px-4 text-right">Tokens</th>
                  <th className="py-3 px-4 text-right">Cost</th>
                  <th className="py-3 px-4 text-right">Latency</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((row) => {
                  const badge = STATUS_BADGE[row.status];
                  const isOpen = expandedId === row.id;
                  return (
                    <Fragment key={row.id}>
                      <tr className="hover:bg-subtle/70 transition">
                        <td className="py-3 px-4 font-mono text-ink-subtle tabular whitespace-nowrap">{formatTime(row.created_at)}</td>
                        <td className="py-3 px-4 font-semibold text-ink whitespace-nowrap max-w-[170px]">
                          <div className="truncate">{row.agent_name}</div>
                          <div className="text-[10px] font-mono text-ink-subtle font-normal">
                            {PROTOCOL_LABELS[(row.protocol ?? "openai_chat") as ProtocolId] ?? row.protocol}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-ink-muted whitespace-nowrap max-w-[150px] truncate">{row.model}</td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-mono font-bold tracking-wider ${badge.cls}`}>{badge.label}</span>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] whitespace-nowrap max-w-[230px] truncate">
                          {row.rule_code ? <span className={row.status === "CACHED" ? "text-brand" : "text-crimson"}>{row.rule_code}</span> : <span className="text-ink-muted">HTTP {row.http_status}</span>}
                        </td>
                        <td className="py-3 px-4 font-mono tabular text-right text-ink-muted whitespace-nowrap">{row.total_tokens.toLocaleString()}</td>
                        <td className="py-3 px-4 font-mono tabular text-right text-mint whitespace-nowrap">{formatUsd(Number(row.estimated_cost_usd))}</td>
                        <td className="py-3 px-4 font-mono tabular text-right text-ink-muted whitespace-nowrap">{row.latency_ms} ms</td>
                        <td className="py-2 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button type="button" onClick={() => downloadShareCatchCard(row)} title="Download Share Catch PNG Scorecard" aria-label="Share Catch PNG" className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-subtle hover:border-brand/60 text-brand cursor-pointer">
                              <Share2 className="w-3.5 h-3.5" />
                            </button>
                            <button type="button" aria-expanded={isOpen} onClick={() => setExpandedId(isOpen ? null : row.id)} aria-label={isOpen ? "Collapse details" : "Expand details"} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-subtle text-ink-muted hover:text-ink cursor-pointer">
                              {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isOpen && (
                        <tr>
                          <td colSpan={9} className="p-0 border-t border-line terminal-box">
                            <div className="p-4 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-mono text-zinc-400">Event ID: {row.id}</span>
                                <div className="flex items-center gap-2">
                                  <button type="button" onClick={() => turnIntoRule(row)} className="inline-flex items-center gap-1.5 rounded-lg border border-brand/50 bg-brand/15 px-3 py-1.5 text-xs font-bold text-brand hover:bg-brand/25 cursor-pointer">
                                    {ruleAddedId === row.id ? <CheckCircle2 className="w-3.5 h-3.5 text-mint" /> : <ShieldPlus className="w-3.5 h-3.5" />}
                                    {ruleAddedId === row.id ? "Rule Saved to DB" : "1-Click Turn Into Rule"}
                                  </button>
                                  <button type="button" onClick={() => downloadShareCatchCard(row)} className="inline-flex items-center gap-1.5 rounded-lg btn-orange px-3 py-1.5 text-xs font-bold cursor-pointer">
                                    <Share2 className="w-3.5 h-3.5" /> Download Share Catch PNG
                                  </button>
                                </div>
                              </div>
                              <div className="grid md:grid-cols-2 gap-4">
                                <div>
                                  <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">Request Summary (Redacted · Zero Keys)</div>
                                  <pre className="rounded-xl border border-line bg-black/50 p-3 text-[11px] font-mono text-zinc-100 overflow-x-auto max-h-48"><code>{JSON.stringify(row.request_summary, null, 2)}</code></pre>
                                </div>
                                <div>
                                  <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400 mb-1.5">Response / Firewall Decision</div>
                                  <pre className="rounded-xl border border-line bg-black/50 p-3 text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-48"><code>{JSON.stringify(row.response_summary, null, 2)}</code></pre>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
