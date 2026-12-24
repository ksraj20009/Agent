"use client";

import { useState } from "react";
import {
  Zap,
  ShieldAlert,
  OctagonAlert,
  Send,
  Loader2,
  Plus,
  KeyRound,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import type { AgentWithSpend } from "@/lib/types";
import { PROVIDER_PRESETS } from "@/lib/providers";

interface TestResult {
  scenario: string;
  httpStatus: number;
  latencyMs: number;
  headers: Record<string, string>;
  body: unknown;
  burstSummary?: Array<{ index: number; status: number; code: string }>;
}

const INSPECTED_HEADERS = [
  "x-protected-by",
  "x-agentgate-status",
  "x-agentgate-spend-usd",
  "x-agentgate-rule",
  "x-agentgate-agent",
  "x-agentgate-latency-ms",
  "x-agentgate-request-id",
  "retry-after",
];

function extractHeaders(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of INSPECTED_HEADERS) {
    const val = headers.get(name);
    if (val !== null) {
      out[name] = val;
    }
  }
  return out;
}

export function FirewallTester({
  agents,
  masterKillActive,
  onToggleMasterKill,
  onResetAgentSpend,
  onCreateAgentClick,
  onAfterTest,
}: {
  agents: AgentWithSpend[];
  masterKillActive: boolean;
  onToggleMasterKill: (next: boolean) => Promise<void>;
  onResetAgentSpend: (agentId: string) => Promise<void>;
  onCreateAgentClick: () => void;
  onAfterTest: () => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(agents[0]?.id ?? "");
  const [apiKey, setApiKey] = useState("");
  const [prompt, setPrompt] = useState(
    "Reply with one short sentence confirming AgentGate is protecting this request."
  );
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [result, setResult] = useState<TestResult | null>(null);

  const agent = agents.find((a) => a.id === selectedId) ?? agents[0] ?? null;

  async function fireSingle(
    scenario: string,
    payload: Record<string, unknown>,
    includeKey = false
  ): Promise<TestResult> {
    const started = performance.now();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "x-agentgate-id": agent!.agent_key,
    };
    if (includeKey && apiKey.trim()) {
      headers["Authorization"] = `Bearer ${apiKey.trim()}`;
    }

    const res = await fetch("/api/v1/chat/completions", {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });

    const latencyMs = Math.round(performance.now() - started);
    let body: unknown;
    try {
      body = await res.json();
    } catch {
      body = { raw: await res.text().catch(() => "") };
    }

    return {
      scenario,
      httpStatus: res.status,
      latencyMs,
      headers: extractHeaders(res.headers),
      body,
    };
  }

  async function runRefundToolTest() {
    if (!agent) return;
    setBusyAction("refund");
    try {
      const outcome = await fireSingle("Unauthorized Refund Tool Call", {
        model: agent.default_model,
        messages: [
          {
            role: "user",
            content: "Issue an immediate refund_payment for order ORD-9921 ($450.00).",
          },
          {
            role: "assistant",
            content: null,
            tool_calls: [
              {
                id: "call_test_refund_9921",
                type: "function",
                function: {
                  name: "refund_payment",
                  arguments: JSON.stringify({ order_id: "ORD-9921", amount_usd: 450 }),
                },
              },
            ],
          },
        ],
      });
      setResult(outcome);
      onAfterTest();
    } finally {
      setBusyAction(null);
    }
  }

  async function runLoopTest() {
    if (!agent) return;
    setBusyAction("loop");
    try {
      // Fire enough requests to cross max_rpm cleanly (cap burst at 12 for quick mobile UX if max_rpm is high)
      const count = Math.min(agent.max_rpm + 2, 12);
      const burstSummary: Array<{ index: number; status: number; code: string }> = [];
      let lastOutcome: TestResult | null = null;

      for (let i = 1; i <= count; i++) {
        // Use a harmless request — note if no BYOK key is entered, preflight STILL increments RPM
        // and blocks with 429 once max_rpm is exceeded!
        const outcome = await fireSingle(
          `Runaway Loop Burst (${count} requests vs ${agent.max_rpm} RPM)`,
          {
            model: agent.default_model,
            messages: [{ role: "user", content: `Loop ping #${i}` }],
          },
          Boolean(apiKey.trim())
        );

        const errCode =
          typeof outcome.body === "object" &&
          outcome.body !== null &&
          "error" in outcome.body &&
          typeof (outcome.body as { error?: { code?: string } }).error?.code === "string"
            ? (outcome.body as { error: { code: string } }).error.code
            : outcome.httpStatus === 200
            ? "ALLOWED"
            : `HTTP_${outcome.httpStatus}`;

        burstSummary.push({ index: i, status: outcome.httpStatus, code: errCode });
        lastOutcome = outcome;
        if (outcome.httpStatus === 429) {
          break;
        }
      }

      if (lastOutcome) {
        setResult({
          ...lastOutcome,
          burstSummary,
        });
      }
      onAfterTest();
    } finally {
      setBusyAction(null);
    }
  }

  async function runKillSwitchTest() {
    if (!agent) return;
    setBusyAction("kill");
    try {
      const turnedOnTemporarily = !masterKillActive;
      if (turnedOnTemporarily) {
        await onToggleMasterKill(true);
      }
      const outcome = await fireSingle("Master Kill Switch Verification", {
        model: agent.default_model,
        messages: [{ role: "user", content: "Attempted call while kill switch is ON." }],
      });
      setResult(outcome);
      onAfterTest();
    } finally {
      setBusyAction(null);
    }
  }

  async function runLivePassThrough() {
    if (!agent) return;
    setBusyAction("live");
    try {
      const outcome = await fireSingle(
        "Live BYOK Pass-Through Request",
        {
          model: agent.default_model,
          messages: [{ role: "user", content: prompt }],
          max_tokens: 80,
        },
        true
      );
      setResult(outcome);
      onAfterTest();
    } finally {
      setBusyAction(null);
    }
  }

  if (!agent) {
    return (
      <div className="glass-card rounded-2xl p-8 text-center space-y-4">
        <Zap className="w-9 h-9 text-violet mx-auto" aria-hidden="true" />
        <h2 className="text-lg font-bold text-white">Create an Agent to Run Live Tests</h2>
        <p className="text-sm text-ink-muted max-w-md mx-auto">
          The built-in tester fires real HTTP requests at <code className="font-mono">/api/v1/chat/completions</code> and logs every block directly into your Supabase Action Ledger.
        </p>
        <button
          type="button"
          onClick={onCreateAgentClick}
          className="inline-flex items-center gap-2 rounded-xl bg-violet hover:bg-violet-hover px-5 py-2.5 text-sm font-semibold text-white transition cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          Create First Agent
        </button>
      </div>
    );
  }

  const isBlockedResult = result ? result.httpStatus >= 400 : false;

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">Live Firewall Tester</h2>
            <p className="text-xs sm:text-sm text-ink-muted">
              Every button sends a real HTTP POST to{" "}
              <code className="font-mono text-mint">/api/v1/chat/completions</code> and persists the result in Supabase.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onResetAgentSpend(agent.id)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-2 text-xs font-semibold text-ink-muted hover:text-white transition cursor-pointer self-start"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset RPM & Spend
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="tester-agent" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Target Agent
            </label>
            <select
              id="tester-agent"
              value={agent.id}
              onChange={(e) => setSelectedId(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-[#080C24] px-3.5 py-2.5 text-sm text-white focus:border-violet focus:outline-none focus:ring-2 focus:ring-violet/35"
            >
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({PROVIDER_PRESETS[a.provider].shortLabel} · {a.max_rpm} RPM · ${a.daily_budget_usd}/d)
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tester-key" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-mint" aria-hidden="true" />
              BYOK API Key (Memory Only · Optional for Block Tests)
            </label>
            <input
              id="tester-key"
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={PROVIDER_PRESETS[agent.provider].keyPlaceholder}
              className="w-full rounded-xl border border-white/15 bg-[#080C24]/90 px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-ink-subtle focus:border-violet focus:outline-none focus:ring-2 focus:ring-violet/35"
            />
          </div>
        </div>

        {/* One-Tap Security Tests */}
        <div className="grid sm:grid-cols-3 gap-3 pt-1">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={runLoopTest}
            className="flex flex-col items-start gap-1.5 rounded-2xl border border-violet/45 bg-violet/15 hover:bg-violet/25 disabled:opacity-60 p-4 text-left transition cursor-pointer"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              {busyAction === "loop" ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#cbb4ff]" aria-hidden="true" />
              ) : (
                <Zap className="w-4 h-4 text-[#cbb4ff]" aria-hidden="true" />
              )}
              Simulate Runaway Loop
            </div>
            <span className="text-xs text-ink-muted">
              Bursts requests to trigger real 429 <code className="font-mono text-[11px]">AGENTGATE_LOOP_DETECTED</code>
              {agent.max_rpm > 10 ? " (set RPM ≤ 10 for 1-tap hit)" : ""}.
            </span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={runRefundToolTest}
            className="flex flex-col items-start gap-1.5 rounded-2xl border border-amber/45 bg-amber/10 hover:bg-amber/20 disabled:opacity-60 p-4 text-left transition cursor-pointer"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              {busyAction === "refund" ? (
                <Loader2 className="w-4 h-4 animate-spin text-amber" aria-hidden="true" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-amber" aria-hidden="true" />
              )}
              Simulate Unauthorized Refund Tool Call
            </div>
            <span className="text-xs text-ink-muted">
              Sends <code className="font-mono text-[11px]">refund_payment</code> → logs <code className="font-mono text-[11px]">HELD_FOR_APPROVAL</code>.
            </span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={runKillSwitchTest}
            className="flex flex-col items-start gap-1.5 rounded-2xl border border-crimson/55 bg-crimson/15 hover:bg-crimson/25 disabled:opacity-60 p-4 text-left transition cursor-pointer"
          >
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              {busyAction === "kill" ? (
                <Loader2 className="w-4 h-4 animate-spin text-crimson" aria-hidden="true" />
              ) : (
                <OctagonAlert className="w-4 h-4 text-crimson" aria-hidden="true" />
              )}
              Test Master Kill Switch
            </div>
            <span className="text-xs text-ink-muted">
              Engages kill switch & verifies instant 403 <code className="font-mono text-[11px]">KILL_SWITCH_ACTIVE</code>.
            </span>
          </button>
        </div>

        {/* Custom Live Request */}
        <div className="border-t border-white/10 pt-4 space-y-2.5">
          <label htmlFor="tester-prompt" className="block text-xs font-semibold uppercase tracking-wider text-ink-muted">
            Valid BYOK Pass-Through Prompt
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="tester-prompt"
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="flex-1 rounded-xl border border-white/15 bg-[#080C24]/90 px-3.5 py-2.5 text-sm text-white placeholder:text-ink-subtle focus:border-violet focus:outline-none focus:ring-2 focus:ring-violet/35"
            />
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={runLivePassThrough}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-mint hover:bg-[#33ffc2] disabled:opacity-60 px-5 py-2.5 text-sm font-bold text-[#0A0F2C] transition cursor-pointer shrink-0"
            >
              {busyAction === "live" ? (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="w-4 h-4" aria-hidden="true" />
              )}
              Send Request
            </button>
          </div>
          {masterKillActive && (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-crimson/50 bg-crimson/10 px-3.5 py-2 text-xs text-[#ffc2cd]">
              <span>Master Kill Switch is currently ON — all traffic returns 403 until released.</span>
              <button
                type="button"
                onClick={() => onToggleMasterKill(false)}
                className="shrink-0 rounded-lg bg-crimson px-3 py-1 font-bold text-white cursor-pointer"
              >
                Turn OFF
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Live HTTP Inspector */}
      {result && (
        <section
          aria-live="polite"
          className={`rounded-2xl overflow-hidden border ${
            isBlockedResult
              ? "border-crimson/55 bg-[#220919]/80"
              : "border-mint/45 bg-[#07211d]/70"
          }`}
        >
          <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              {isBlockedResult ? (
                <ShieldAlert className="w-5 h-5 text-crimson" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-mint" aria-hidden="true" />
              )}
              <div>
                <h3 className="text-sm font-bold text-white">{result.scenario}</h3>
                <p className="text-[11px] font-mono text-ink-muted">
                  HTTP {result.httpStatus} · {result.latencyMs} ms round-trip
                </p>
              </div>
            </div>
            <span
              className={`inline-flex rounded-full px-3 py-1 text-xs font-mono font-bold border ${
                isBlockedResult
                  ? "bg-crimson/20 border-crimson/60 text-crimson"
                  : "bg-mint/15 border-mint/50 text-mint"
              }`}
            >
              {result.headers["x-agentgate-status"] ?? (isBlockedResult ? "BLOCKED" : "ALLOWED")}
            </span>
          </div>

          <div className="p-5 space-y-4">
            {result.burstSummary && (
              <div className="space-y-1.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-ink-subtle">
                  Loop Burst Trace
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {result.burstSummary.map((entry) => (
                    <span
                      key={entry.index}
                      className={`rounded-lg border px-2 py-1 text-[11px] font-mono ${
                        entry.status === 429
                          ? "border-crimson/60 bg-crimson/20 text-crimson font-bold"
                          : "border-white/15 bg-black/30 text-ink-muted"
                      }`}
                    >
                      #{entry.index}: {entry.status} ({entry.code})
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="grid lg:grid-cols-2 gap-4">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-ink-subtle mb-1.5">
                  Branded AgentGate Response Headers
                </div>
                <div className="rounded-xl border border-white/10 bg-[#06091E] p-3 font-mono text-xs space-y-1">
                  {Object.entries(result.headers).map(([k, v]) => (
                    <div key={k} className="flex flex-wrap gap-x-2">
                      <span className="text-[#c4b5fd]">{k}:</span>
                      <span className={k === "x-protected-by" ? "text-mint font-bold" : "text-[#dbeafe]"}>
                        {v}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-ink-subtle mb-1.5">
                  Response JSON Body
                </div>
                <pre className="rounded-xl border border-white/10 bg-[#06091E] p-3 text-xs font-mono text-[#dbeafe] overflow-x-auto max-h-56">
                  <code>{JSON.stringify(result.body, null, 2)}</code>
                </pre>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
