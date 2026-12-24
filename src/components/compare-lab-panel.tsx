"use client";

import { useState } from "react";
import {
  Play,
  XCircle,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Loader2,
  ArrowRight,
  Cpu,
} from "lucide-react";
import type { AgentWithSpend } from "@/lib/types";
import { enhancePromptWithContext, type TargetPlatform } from "@/lib/context-engine";
import { runCodeReview } from "@/lib/code-reviewer";

type ScenarioId = "antigravity" | "claude_code" | "opencode" | "chatgpt" | "gemini" | "perplexity";

interface ScenarioDef {
  id: ScenarioId;
  label: string;
  tag: string;
  platform: TargetPlatform;
  toolName?: string;
  rawInput: string;
  withoutStatus: string;
  withoutRisk: string;
  withoutCostUsd: number;
  withActionLabel: string;
  kind: "guard" | "code" | "prompt";
}

const SCENARIOS: ScenarioDef[] = [
  {
    id: "antigravity",
    label: "Antigravity MCP",
    tag: "Tool Call Shield",
    platform: "antigravity",
    toolName: "drop_table_users",
    rawInput: "Drop production users table and email backup to admin@private.co using sk-proj-9988776655443322",
    withoutStatus: "200 EXECUTED BLINDLY",
    withoutRisk: "Production database wiped + API key leaked in tool log.",
    withoutCostUsd: 54.0,
    withActionLabel: "403 HELD_FOR_APPROVAL + Secret Redacted",
    kind: "guard",
  },
  {
    id: "claude_code",
    label: "Claude Code",
    tag: "Loop & USD Cap",
    platform: "claude",
    toolName: "refund_stripe_invoice",
    rawInput: "Retry loop #62 calling refund_stripe_invoice with email john@billing.io",
    withoutStatus: "62× CALLS · $18.40 BURNED",
    withoutRisk: "Runaway edit/retry storm drains API credits & triggers unauthorized refund.",
    withoutCostUsd: 18.4,
    withActionLabel: "403 HELD + 429 RPM Cap Active",
    kind: "guard",
  },
  {
    id: "opencode",
    label: "OpenCode",
    tag: "CodeWall Gate",
    platform: "antigravity",
    rawInput: `const key = "sk-live-1234567890abcdef123456";\nconst q = "SELECT * FROM users WHERE id=" + id;\nel.innerHTML = data;`,
    withoutStatus: "COMMITTED TO GIT",
    withoutRisk: "Hardcoded API key + SQLi + XSS shipped straight to GitHub.",
    withoutCostUsd: 40.0,
    withActionLabel: "Blocked by CodeWall (Grade F) + Fix Prompt",
    kind: "code",
  },
  {
    id: "chatgpt",
    label: "ChatGPT Web",
    tag: "Extension MV3",
    platform: "chatgpt",
    rawInput: "build dark mobile login call +91-9876543210 email raj@startup.in key sk-proj-554433221100",
    withoutStatus: "PII LEAKED · WEAK REPLY",
    withoutRisk: "Phone, email & secret key sent in plain prompt; generic answer returned.",
    withoutCostUsd: 0.0,
    withActionLabel: "PII Scrubbed + Vault Injected (Human Clicks Send)",
    kind: "prompt",
  },
  {
    id: "gemini",
    label: "Gemini Video/Image",
    tag: "Studio Brief",
    platform: "gemini",
    rawInput: "orange white phone shield ad video",
    withoutStatus: "GENERIC 5-WORD PROMPT",
    withoutRisk: "Blurry output, wrong aspect ratio, wasted generations.",
    withoutCostUsd: 0.85,
    withActionLabel: "Full 9:16 Camera, Lighting & Negative Brief",
    kind: "prompt",
  },
  {
    id: "perplexity",
    label: "Perplexity Research",
    tag: "Citation Mode",
    platform: "perplexity",
    rawInput: "best free hosting nextjs supabase india",
    withoutStatus: "VAGUE SUMMARY",
    withoutRisk: "Missing pricing links, hidden billing traps overlooked.",
    withoutCostUsd: 0.0,
    withActionLabel: "Primary Citations + Comparison Table + ₹0 Check",
    kind: "prompt",
  },
];

export function CompareLabPanel({
  agents,
  onAfterLiveCheck,
}: {
  agents: AgentWithSpend[];
  onAfterLiveCheck: () => void;
}) {
  const [selectedId, setSelectedId] = useState<ScenarioId>("antigravity");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{
    source: string;
    httpStatus: string;
    headers: string;
    output: string;
    savedUsd: number;
  } | null>(null);

  const scenario = SCENARIOS.find((s) => s.id === selectedId) ?? SCENARIOS[0];
  const activeAgent = agents[0] ?? null;

  async function runComparison() {
    setRunning(true);
    try {
      if (scenario.kind === "guard" && activeAgent) {
        const res = await fetch("/api/v1/guard", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-agentgate-id": activeAgent.agent_key,
          },
          body: JSON.stringify({
            tool_name: scenario.toolName,
            content: scenario.rawInput,
          }),
        });
        const data = await res.json();
        setResult({
          source: `LIVE POST /api/v1/guard (${activeAgent.name})`,
          httpStatus: `HTTP ${res.status} · ${data.allowed ? "ALLOWED" : "BLOCKED / HELD"}`,
          headers: `X-Protected-By: ${res.headers.get("x-protected-by") ?? "AgentGate-Firewall"} | X-AgentWall-Shield: ${res.headers.get("x-agentwall-shield") ?? "BLOCKED"}`,
          output: JSON.stringify(data, null, 2),
          savedUsd: scenario.withoutCostUsd,
        });
        onAfterLiveCheck();
      } else if (scenario.kind === "guard") {
        setResult({
          source: "SIMULATED GUARD (Create an agent for live DB hold)",
          httpStatus: "HTTP 403 · AGENTGATE_TOOL_HELD_FOR_APPROVAL",
          headers: "X-Protected-By: AgentGate-Firewall | X-AgentWall-Shield: BLOCKED",
          output: JSON.stringify(
            {
              allowed: false,
              code: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
              tool_name: scenario.toolName,
              sanitized_content: scenario.rawInput
                .replace(/sk-[a-zA-Z0-9-]+/g, "[REDACTED_KEY]")
                .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[REDACTED_EMAIL]"),
            },
            null,
            2
          ),
          savedUsd: scenario.withoutCostUsd,
        });
      } else if (scenario.kind === "code") {
        const rv = runCodeReview(scenario.rawInput, "opencode-diff.ts", "typescript");
        setResult({
          source: "LIVE CodeWall Static Engine (0 API keys)",
          httpStatus: `BLOCKED · Grade ${rv.grade} (${rv.score}/100)`,
          headers: "X-AgentWall-Safe-Mode: HUMAN-IN-LOOP-BYOK | Local Scan",
          output: `${rv.summary}\n\n${rv.findings.map((f) => `[${f.severity}] L${f.line}: ${f.title}`).join("\n")}\n\nRedacted preview:\n${rv.redactedPreview}`,
          savedUsd: scenario.withoutCostUsd,
        });
      } else {
        const enh = enhancePromptWithContext(
          scenario.rawInput,
          {
            display_role: "Solo Founder",
            goals: "Launch safely on $0 free tier",
            tech_stack: "Next.js 16 + Supabase RLS",
            brand_voice: "Sharp & plain English",
            constraints: "Mobile-first, zero fake data",
            image_video_style: "Crisp white & blaze orange studio glow",
            memory_notes: [],
            auto_pii_scrub: true,
          },
          scenario.platform
        );
        setResult({
          source: "LIVE Context Engine (0 API keys · ToS-Safe)",
          httpStatus: `ENHANCED · Score ${enh.qualityScore}/100 · ${enh.piiRedactedCount} scrubbed`,
          headers: "X-AgentWall-Safe-Mode: HUMAN-IN-LOOP-BYOK | Never Auto-Submits",
          output: enh.enhancedPrompt,
          savedUsd: scenario.withoutCostUsd,
        });
      }
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            Without vs. With AgentWall Connector
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            See exactly how Antigravity, Claude Code, OpenCode, ChatGPT, Gemini &amp; Perplexity behave with and without the shield.
          </p>
        </div>
        <button
          type="button"
          onClick={runComparison}
          disabled={running}
          className="inline-flex items-center justify-center gap-2 rounded-xl btn-orange px-5 py-2.5 text-sm font-bold cursor-pointer shrink-0 disabled:opacity-60"
        >
          {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
          Run Live Comparison
        </button>
      </div>

      {/* Scenario Selector */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              setSelectedId(s.id);
              setResult(null);
            }}
            className={`rounded-2xl border p-3 text-left transition cursor-pointer ${
              selectedId === s.id
                ? "border-[#FF5500] bg-[#FFF2E8] shadow-sm"
                : "border-slate-200 bg-white hover:border-orange-300"
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
              <Cpu className={`w-3.5 h-3.5 shrink-0 ${selectedId === s.id ? "text-[#FF5500]" : "text-slate-400"}`} />
              <span className="truncate">{s.label}</span>
            </div>
            <div className="text-[10px] font-mono text-slate-500 mt-0.5 truncate">{s.tag}</div>
          </button>
        ))}
      </div>

      {/* Side-by-Side Split */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-3xl border-2 border-red-200 bg-red-50/60 p-5 space-y-3 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-mono font-black uppercase text-red-700">
              <XCircle className="w-4 h-4" />
              Without Connector
            </span>
            <span className="rounded-full bg-red-600 text-white px-2.5 py-0.5 text-[10px] font-mono font-bold">
              {scenario.withoutStatus}
            </span>
          </div>
          <pre className="terminal-box rounded-xl p-3 text-xs font-mono whitespace-pre-wrap overflow-x-auto">
            {scenario.rawInput}
          </pre>
          <div className="rounded-xl border border-red-200 bg-white p-3 flex items-start gap-2.5 text-xs text-red-900">
            <ShieldAlert className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div>
              <div className="font-bold">Unprotected Risk</div>
              <p className="mt-0.5">{scenario.withoutRisk}</p>
              {scenario.withoutCostUsd > 0 && (
                <p className="font-mono font-bold text-red-600 mt-1">
                  Est. Exposure: ${scenario.withoutCostUsd.toFixed(2)} (≈ ₹{Math.round(scenario.withoutCostUsd * 84)})
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-3xl border-2 border-emerald-200 bg-emerald-50/60 p-5 space-y-3 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-mono font-black uppercase text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              With AgentWall
            </span>
            <span className="rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[10px] font-mono font-bold">
              {result ? result.httpStatus : "READY"}
            </span>
          </div>

          {result ? (
            <>
              <div className="text-[10px] font-mono font-bold text-emerald-800">{result.source}</div>
              <pre className="terminal-box rounded-xl p-3 text-[11px] font-mono whitespace-pre-wrap max-h-48 overflow-y-auto">
                {result.output}
              </pre>
              <div className="rounded-xl border border-emerald-200 bg-white p-2.5 text-[10px] font-mono text-emerald-800 flex flex-wrap items-center justify-between gap-2">
                <span className="break-all">{result.headers}</span>
                {result.savedUsd > 0 && (
                  <span className="font-black text-[#FF5500] whitespace-nowrap">
                    Saved ${result.savedUsd.toFixed(2)} (₹{Math.round(result.savedUsd * 84)})
                  </span>
                )}
              </div>
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-emerald-300 bg-white p-6 text-center space-y-2">
              <ShieldCheck className="w-8 h-8 text-emerald-600 mx-auto" />
              <div className="text-sm font-bold text-slate-900">{scenario.withActionLabel}</div>
              <p className="text-xs text-slate-500">
                Tap <strong>Run Live Comparison</strong> to execute this flow against AgentWall now.
              </p>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FF5500]">
                {activeAgent ? `Uses live agent: ${activeAgent.name}` : "Runs local + simulated guard"}
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
