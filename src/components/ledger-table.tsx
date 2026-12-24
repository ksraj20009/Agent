"use client";

import { Fragment, useState, useMemo } from "react";
import { ChevronDown, ChevronUp, Search, RefreshCw, Activity, Download } from "lucide-react";
import { PROTOCOL_LABELS, type LogStatus, type ProtocolId, type RequestLog } from "@/lib/types";
import { formatUsd } from "@/lib/pricing";

const STATUS_BADGE: Record<LogStatus, { label: string; cls: string }> = {
  ALLOWED: {
    label: "ALLOWED",
    cls: "bg-emerald-50 border-emerald-300 text-mint",
  },
  BLOCKED: {
    label: "BLOCKED",
    cls: "bg-red-50 border-red-300 text-crimson",
  },
  HELD_FOR_APPROVAL: {
    label: "HELD",
    cls: "bg-amber-50 border-amber-300 text-amber",
  },
  UPSTREAM_ERROR: {
    label: "ERROR",
    cls: "bg-white/10 border-white/25 text-slate-600",
  },
};

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function csvCell(value: unknown): string {
  const str = String(value ?? "").replace(/"/g, '""');
  return `"${str}"`;
}

export function LedgerTable({
  logs,
  refreshing,
  onRefresh,
}: {
  logs: RequestLog[];
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const [statusFilter, setStatusFilter] = useState<"ALL" | LogStatus>("ALL");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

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

  function exportCsv() {
    const headers = [
      "timestamp",
      "agent_name",
      "protocol",
      "model",
      "provider",
      "status",
      "rule_code",
      "http_status",
      "prompt_tokens",
      "completion_tokens",
      "total_tokens",
      "estimated_cost_usd",
      "latency_ms",
    ];
    const lines = [
      headers.join(","),
      ...filtered.map((row) =>
        [
          row.created_at,
          row.agent_name,
          row.protocol ?? "openai_chat",
          row.model,
          row.provider,
          row.status,
          row.rule_code ?? "",
          row.http_status,
          row.prompt_tokens,
          row.completion_tokens,
          row.total_tokens,
          row.estimated_cost_usd,
          row.latency_ms,
        ]
          .map(csvCell)
          .join(",")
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
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto ag-tablist pb-1">
          {(
            [
              { id: "ALL", label: "All" },
              { id: "ALLOWED", label: "Allowed" },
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
                  ? "bg-violet border-violet text-white"
                  : "bg-[#FFF8F2] border-orange-100 text-slate-600 hover:text-slate-900 hover:bg-white/[0.08]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 md:w-56">
            <Search
              className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search agent, model, protocol..."
              aria-label="Filter action ledger"
              className="w-full rounded-xl border border-slate-300 bg-[#FFF8F2] pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-500 focus:border-violet focus:outline-none focus:ring-2 focus:ring-orange-200"
            />
          </div>
          <button
            type="button"
            onClick={exportCsv}
            disabled={filtered.length === 0}
            aria-label="Export ledger CSV"
            title="Export filtered rows to CSV"
            className="inline-flex h-10 items-center justify-center gap-1.5 shrink-0 rounded-xl border border-slate-300 bg-slate-50 hover:bg-orange-50 disabled:opacity-40 px-3 text-xs font-semibold text-slate-600 hover:text-slate-900 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">CSV</span>
          </button>
          <button
            type="button"
            onClick={exportJson}
            disabled={filtered.length === 0}
            aria-label="Export ledger JSON"
            title="Export filtered rows to JSON"
            className="hidden sm:inline-flex h-10 items-center justify-center shrink-0 rounded-xl border border-slate-300 bg-slate-50 hover:bg-orange-50 disabled:opacity-40 px-3 text-xs font-mono font-semibold text-slate-600 hover:text-slate-900 transition cursor-pointer"
          >
            JSON
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="Refresh ledger"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 hover:bg-orange-50 text-slate-600 hover:text-slate-900 transition cursor-pointer"
          >
            <RefreshCw
              className={`w-4 h-4 ${refreshing ? "animate-spin text-mint" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center space-y-2">
          <Activity className="w-8 h-8 text-slate-500 mx-auto" aria-hidden="true" />
          <p className="text-sm font-semibold text-slate-900">No ledger entries match</p>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Send a request through <code className="font-mono">/api/v1/chat/completions</code> or open the Test Firewall tab to watch live telemetry stream here in real time.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile card layout (< md) */}
          <div className="md:hidden space-y-2.5">
            {filtered.map((row) => {
              const badge = STATUS_BADGE[row.status];
              const isOpen = expandedId === row.id;
              return (
                <article key={row.id} className="glass-card rounded-2xl overflow-hidden">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedId(isOpen ? null : row.id)}
                    className="w-full p-4 text-left space-y-2 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-mono font-bold tracking-wider ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 tabular">
                        {formatTime(row.created_at)} · HTTP {row.http_status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 truncate">
                          {row.agent_name}
                        </div>
                        <div className="text-xs font-mono text-slate-600 truncate">
                          {row.model}
                          {row.rule_code ? ` · ${row.rule_code}` : ""}
                        </div>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-600 shrink-0" aria-hidden="true" />
                      )}
                    </div>

                    <div className="flex items-center gap-4 pt-1 text-[11px] font-mono tabular text-slate-600">
                      <span>{row.total_tokens.toLocaleString()} tok</span>
                      <span className="text-mint">{formatUsd(Number(row.estimated_cost_usd))}</span>
                      <span>{row.latency_ms} ms</span>
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-orange-100 terminal-box p-3.5 space-y-2.5">
                      <div>
                        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1">
                          Request Summary (Redacted)
                        </div>
                        <pre className="text-[11px] font-mono text-zinc-100 overflow-x-auto max-h-40">
                          <code>{JSON.stringify(row.request_summary, null, 2)}</code>
                        </pre>
                      </div>
                      <div>
                        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1">
                          Response / Decision Summary
                        </div>
                        <pre className="text-[11px] font-mono text-emerald-950 overflow-x-auto max-h-40">
                          <code>{JSON.stringify(row.response_summary, null, 2)}</code>
                        </pre>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          {/* Desktop table (>= md) */}
          <div
            role="region"
            aria-label="Real-time AgentGate action ledger"
            tabIndex={0}
            className="hidden md:block glass-card rounded-2xl overflow-x-auto focus:outline-none focus:ring-2 focus:ring-orange-300"
          >
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-orange-100 bg-[#FFF8F2] text-[11px] font-mono uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Agent</th>
                  <th className="py-3 px-4">Model</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Rule / HTTP</th>
                  <th className="py-3 px-4 text-right">Tokens</th>
                  <th className="py-3 px-4 text-right">Cost</th>
                  <th className="py-3 px-4 text-right">Latency</th>
                  <th className="py-3 px-4 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-orange-100">
                {filtered.map((row) => {
                  const badge = STATUS_BADGE[row.status];
                  const isOpen = expandedId === row.id;
                  return (
                    <Fragment key={row.id}>
                      <tr className="hover:bg-[#FFF8F2] transition">
                        <td className="py-3 px-4 font-mono text-slate-500 tabular whitespace-nowrap">
                          {formatTime(row.created_at)}
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-900 whitespace-nowrap max-w-[180px]">
                          <div className="truncate">{row.agent_name}</div>
                          <div className="text-[10px] font-mono text-slate-500 font-normal">
                            {PROTOCOL_LABELS[(row.protocol ?? "openai_chat") as ProtocolId] ?? row.protocol}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap max-w-[160px] truncate">
                          {row.model}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-mono font-bold tracking-wider ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap max-w-[240px] truncate">
                          {row.rule_code ? (
                            <span className="text-red-300">{row.rule_code}</span>
                          ) : (
                            <span>HTTP {row.http_status}</span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-mono tabular text-right text-slate-600 whitespace-nowrap">
                          {row.total_tokens.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 font-mono tabular text-right text-mint whitespace-nowrap">
                          {formatUsd(Number(row.estimated_cost_usd))}
                        </td>
                        <td className="py-3 px-4 font-mono tabular text-right text-slate-600 whitespace-nowrap">
                          {row.latency_ms} ms
                        </td>
                        <td className="py-2 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            aria-label={isOpen ? "Collapse details" : "Expand details"}
                            onClick={() => setExpandedId(isOpen ? null : row.id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-orange-100 bg-slate-50 hover:bg-orange-50 text-slate-600 hover:text-slate-900 transition cursor-pointer"
                          >
                            {isOpen ? (
                              <ChevronUp className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="w-4 h-4" aria-hidden="true" />
                            )}
                          </button>
                        </td>
                      </tr>

                      {isOpen && (
                        <tr>
                          <td colSpan={9} className="p-0 border-t border-orange-100 terminal-box">
                            <div className="grid md:grid-cols-2 gap-4 p-4">
                              <div>
                                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                                  Request Summary (Redacted · No API Keys)
                                </div>
                                <pre className="rounded-xl border border-orange-100 terminal-box p-3 text-[11px] font-mono text-zinc-100 overflow-x-auto max-h-48">
                                  <code>{JSON.stringify(row.request_summary, null, 2)}</code>
                                </pre>
                              </div>
                              <div>
                                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                                  Response / Firewall Decision
                                </div>
                                <pre className="rounded-xl border border-orange-100 terminal-box p-3 text-[11px] font-mono text-emerald-950 overflow-x-auto max-h-48">
                                  <code>{JSON.stringify(row.response_summary, null, 2)}</code>
                                </pre>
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
