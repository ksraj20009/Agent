"use client";

import { useState } from "react";
import {
  Plug,
  Copy,
  Check,
  Download,
  Activity,
  Loader2,
  ShieldCheck,
  Award,
  FileJson,
  Upload,
} from "lucide-react";
import type { AgentWithSpend } from "@/lib/types";
import { CONNECTOR_SPECS, type ConnectorId } from "@/lib/connector-configs";

export function ConnectorsHubPanel({
  agents,
  origin,
  onNotify,
}: {
  agents: AgentWithSpend[];
  origin: string;
  onNotify: (kind: "mint" | "crimson", msg: string) => void;
}) {
  const [selectedAgentId, setSelectedAgentId] = useState<string>(agents[0]?.id ?? "");
  const [connectorId, setConnectorId] = useState<ConnectorId>("antigravity");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [pinging, setPinging] = useState(false);
  const [pingResult, setPingResult] = useState<{
    ok: boolean;
    latencyMs: number;
    toolsCount: number;
    shieldHeader: string;
    safeModeHeader: string;
  } | null>(null);

  const agent = agents.find((a) => a.id === selectedAgentId) ?? agents[0] ?? null;
  const spec = CONNECTOR_SPECS.find((c) => c.id === connectorId) ?? CONNECTOR_SPECS[0];
  const baseUrl = origin || "https://your-agentwall-app.vercel.app";
  const agentKey = agent?.agent_key ?? "ag_live_YOUR_AGENT_ID";
  const code = spec.buildCode(baseUrl, agentKey, agent?.default_model ?? "gpt-4o-mini");

  const badgeMarkdown = `[![Protected by AgentWall](${baseUrl}/api/badge?label=AgentWall&status=PROTECTED)](${baseUrl}/security)`;
  const [importing, setImporting] = useState(false);

  async function copy(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
      onNotify("mint", "Copied to clipboard!");
    } catch {
      onNotify("crimson", "Clipboard blocked — select text and copy manually.");
    }
  }

  function downloadFile(filename: string, content: string, mime = "application/json") {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    onNotify("mint", `Downloaded ${filename}`);
  }

  async function runMcpPing() {
    setPinging(true);
    const t0 = performance.now();
    try {
      const res = await fetch("/api/v1/mcp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(agent ? { "x-agentgate-id": agent.agent_key } : {}),
        },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      });
      const data = await res.json();
      const toolsCount = Array.isArray(data?.result?.tools) ? data.result.tools.length : 0;
      setPingResult({
        ok: res.ok && toolsCount > 0,
        latencyMs: Math.round(performance.now() - t0),
        toolsCount,
        shieldHeader: res.headers.get("x-agentwall-shield") ?? "ACTIVE",
        safeModeHeader: res.headers.get("x-agentwall-safe-mode") ?? "HUMAN-IN-LOOP-BYOK",
      });
      onNotify("mint", `MCP Server live! ${toolsCount} firewall tools responding.`);
    } catch {
      setPingResult({
        ok: false,
        latencyMs: Math.round(performance.now() - t0),
        toolsCount: 0,
        shieldHeader: "ERROR",
        safeModeHeader: "OFFLINE",
      });
      onNotify("crimson", "Could not reach /api/v1/mcp.");
    } finally {
      setPinging(false);
    }
  }

  function exportPolicyBundle() {
    const safeExport = agents.map((a) => ({
      name: a.name,
      provider: a.provider,
      default_model: a.default_model,
      max_rpm: a.max_rpm,
      hourly_budget_usd: a.hourly_budget_usd,
      daily_budget_usd: a.daily_budget_usd,
      blocked_tools: a.blocked_tools,
      allow_tools: a.allow_tools,
      pii_redaction: a.pii_redaction,
      prompt_injection_guard: a.prompt_injection_guard,
      max_tokens_per_request: a.max_tokens_per_request,
      congestion_mode: a.congestion_mode,
    }));
    downloadFile(
      "agentwall-policies-backup.json",
      JSON.stringify({ exported_at: new Date().toISOString(), agents: safeExport }, null, 2)
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Plug className="w-5 h-5 text-[#FF5500]" />
            Universal Connectors Hub
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            One-click MCP &amp; proxy configs for Antigravity, Claude Code, OpenCode, Cursor, Claude Desktop, OpenAI, Gemini &amp; n8n.
          </p>
        </div>

        <button
          type="button"
          onClick={runMcpPing}
          disabled={pinging}
          className="inline-flex items-center justify-center gap-2 rounded-xl btn-orange px-4 py-2.5 text-xs sm:text-sm font-bold cursor-pointer shrink-0 disabled:opacity-60"
        >
          {pinging ? <Loader2 className="w-4 h-4 animate-spin" /> : <Activity className="w-4 h-4" />}
          Live MCP Ping Test
        </button>
      </div>

      {pingResult && (
        <div
          className={`rounded-2xl border p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono ${
            pingResult.ok
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          <span className="inline-flex items-center gap-1.5 font-bold">
            <ShieldCheck className="w-4 h-4" />
            {pingResult.ok
              ? `MCP ONLINE · ${pingResult.toolsCount} tools · ${pingResult.latencyMs}ms`
              : "MCP Ping Failed"}
          </span>
          <span>
            Shield: {pingResult.shieldHeader} · SafeMode: {pingResult.safeModeHeader}
          </span>
        </div>
      )}

      {/* Agent selector */}
      <div className="glass-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs font-bold text-slate-700">
          Target Agent Profile:
        </div>
        {agents.length > 0 ? (
          <select
            value={selectedAgentId || agents[0].id}
            onChange={(e) => setSelectedAgentId(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono text-slate-900 focus:border-[#FF5500] focus:outline-none"
          >
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} ({a.agent_key.slice(0, 14)}…)
              </option>
            ))}
          </select>
        ) : (
          <span className="text-xs font-mono text-slate-500">
            Showing template ID — create an agent in Agents tab to inject your real key.
          </span>
        )}
      </div>

      {/* Connector Grid + Code Card */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 grid grid-cols-2 lg:grid-cols-1 gap-2 min-w-0">
          {CONNECTOR_SPECS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setConnectorId(c.id)}
              className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
                connectorId === c.id
                  ? "border-[#FF5500] bg-[#FFF2E8] shadow-sm"
                  : "border-slate-200 bg-white hover:border-orange-300"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-slate-900 truncate">{c.name}</span>
                <span
                  className={`hidden sm:inline-block rounded-md px-1.5 py-0.5 font-mono text-[9px] font-bold shrink-0 ${
                    connectorId === c.id ? "bg-[#FF5500] text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {c.badge}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 font-mono truncate mt-0.5">{c.filename}</div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-8 glass-card-strong rounded-3xl p-5 space-y-4 min-w-0">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-slate-900">{spec.name}</h2>
                <span className="rounded-full bg-[#FFF2E8] border border-[#FFBA8C] px-2.5 py-0.5 text-[10px] font-mono font-bold text-[#C2410C]">
                  {spec.badge}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1">{spec.description}</p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                type="button"
                onClick={() => copy(code, "code")}
                className="inline-flex items-center gap-1.5 rounded-xl btn-orange px-3.5 py-2 text-xs font-bold cursor-pointer"
              >
                {copiedKey === "code" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === "code" ? "Copied!" : "Copy Config"}
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadFile(
                    spec.filename,
                    code,
                    spec.filename.endsWith(".json") ? "application/json" : "text/plain"
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300 bg-white hover:bg-[#FFF2E8] px-3.5 py-2 text-xs font-bold text-[#C2410C] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                {spec.filename}
              </button>
            </div>
          </div>

          <pre className="terminal-box rounded-2xl p-4 text-xs font-mono overflow-x-auto leading-relaxed">
            <code>{code}</code>
          </pre>

          <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700 bg-[#FFF8F2] border border-orange-100 rounded-2xl p-4">
            {spec.installSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      </div>

      {/* Extras: README Badge + Export/Import Policy JSON */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="glass-card rounded-2xl p-5 space-y-3 min-w-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-[#FF5500]" />
              Self-Hosted GitHub Badge
            </h3>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/api/badge?label=AgentWall&status=PROTECTED"
              alt="AgentWall Protected badge"
              width={160}
              height={24}
            />
          </div>
          <pre className="terminal-box rounded-xl p-3 text-[11px] font-mono overflow-x-auto">
            {badgeMarkdown}
          </pre>
          <button
            type="button"
            onClick={() => copy(badgeMarkdown, "badge")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300 bg-[#FFF2E8] hover:bg-orange-100 px-3.5 py-2 text-xs font-bold text-[#C2410C] cursor-pointer"
          >
            {copiedKey === "badge" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            Copy Badge Markdown
          </button>
        </div>

        <div className="glass-card rounded-2xl p-5 space-y-3 flex flex-col justify-between min-w-0">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <FileJson className="w-4 h-4 text-[#FF5500]" />
              Backup &amp; Restore Policies (.json)
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Export all agent limits, allowlists, blocked keywords &amp; congestion caps — or import a backup directly into Supabase (zero API keys stored).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={exportPolicyBundle}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-4 py-2 text-xs font-bold text-slate-900 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#FF5500]" />
              Export JSON
            </button>
            <label className="inline-flex items-center gap-1.5 rounded-xl btn-orange px-4 py-2 text-xs font-bold cursor-pointer">
              {importing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              {importing ? "Importing…" : "Import JSON"}
              <input
                type="file"
                accept="application/json,.json"
                className="hidden"
                disabled={importing}
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setImporting(true);
                  try {
                    const parsed = JSON.parse(await file.text()) as { agents?: Array<Record<string, unknown>> };
                    const list = Array.isArray(parsed?.agents) ? parsed.agents.slice(0, 10) : [];
                    if (list.length === 0) throw new Error("No valid agents[] array found in JSON.");
                    let okCount = 0;
                    for (const row of list) {
                      const res = await fetch("/api/agents", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          name: String(row.name ?? "Imported Agent").slice(0, 60),
                          provider: String(row.provider ?? "openai"),
                          default_model: String(row.default_model ?? "gpt-4o-mini"),
                          max_rpm: Number(row.max_rpm ?? 30),
                          hourly_budget_usd: Number(row.hourly_budget_usd ?? 2),
                          daily_budget_usd: Number(row.daily_budget_usd ?? 5),
                          blocked_tools: Array.isArray(row.blocked_tools) ? row.blocked_tools : ["delete_", "refund_", "transfer_", "drop_table"],
                          allow_tools: Array.isArray(row.allow_tools) ? row.allow_tools : [],
                          pii_redaction: Boolean(row.pii_redaction ?? true),
                          prompt_injection_guard: Boolean(row.prompt_injection_guard ?? true),
                          max_tokens_per_request: typeof row.max_tokens_per_request === "number" ? row.max_tokens_per_request : 1024,
                          congestion_mode: row.congestion_mode === "burst_grace" ? "burst_grace" : "strict",
                        }),
                      });
                      if (res.ok) okCount += 1;
                    }
                    onNotify(okCount > 0 ? "mint" : "crimson", `Imported ${okCount}/${list.length} agent policy profile(s)! Refresh Agents tab to view.`);
                  } catch (err) {
                    onNotify("crimson", err instanceof Error ? err.message : "Invalid policy JSON.");
                  } finally {
                    setImporting(false);
                    e.target.value = "";
                  }
                }}
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
