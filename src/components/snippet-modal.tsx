"use client";

import { useEffect, useRef, useState } from "react";
import { X, Copy, Check, Terminal, RefreshCw, Loader2 } from "lucide-react";
import type { AgentWithSpend } from "@/lib/types";
import { PROVIDER_PRESETS } from "@/lib/providers";

type SnippetLang =
  | "mcp"
  | "openai"
  | "responses"
  | "anthropic"
  | "gemini"
  | "guard"
  | "curl";

export function SnippetModal({
  agent,
  origin,
  onClose,
  onKeyRotated,
}: {
  agent: AgentWithSpend | null;
  origin: string;
  onClose: () => void;
  onKeyRotated: (agentId: string, newKey: string) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [lang, setLang] = useState<SnippetLang>("mcp");
  const [copiedKey, setCopiedKey] = useState<"snippet" | "id" | null>(null);
  const [rotating, setRotating] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (agent) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [agent]);

  if (!agent) {
    return <dialog ref={dialogRef} aria-label="Integration snippet" />;
  }

  const root = origin || "https://your-domain.com";
  const baseUrl = `${root}/api/v1`;
  const keyPlaceholder = PROVIDER_PRESETS[agent.provider].keyPlaceholder;

  const snippets: Record<SnippetLang, { title: string; code: string; note: string }> = {
    mcp: {
      title: "Antigravity / Cursor / Claude Desktop (MCP Firewall)",
      note: "Add this inside mcp_config.json. Any AI agent calls agentgate_check_action BEFORE executing shell commands, refunds, DB drops, or external writes.",
      code: `{
  "mcpServers": {
    "agentgate-firewall": {
      "url": "${baseUrl}/mcp",
      "headers": {
        "x-agentgate-id": "${agent.agent_key}"
      }
    }
  }
}`,
    },
    openai: {
      title: "OpenAI SDK (Works for OpenRouter, Groq, DeepSeek, Mistral, xAI, Together, Cohere, Ollama)",
      note: "Drop-in replacement for any OpenAI-compatible client.",
      code: `import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.LLM_API_KEY, // ${keyPlaceholder} (never stored)
  baseURL: "${baseUrl}",
  defaultHeaders: { "x-agentgate-id": "${agent.agent_key}" },
});

const res = await client.chat.completions.create({
  model: "${agent.default_model}",
  messages: [{ role: "user", content: "Hello from ${agent.name}" }],
});`,
    },
    responses: {
      title: "OpenAI Responses API / Agents SDK / Codex",
      note: "Route next-gen Responses API agent loops through AgentGate.",
      code: `import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: "${baseUrl}",
  defaultHeaders: { "x-agentgate-id": "${agent.agent_key}" },
});

const res = await client.responses.create({
  model: "${agent.default_model}",
  input: "Summarize today's tickets safely.",
});`,
    },
    anthropic: {
      title: "Anthropic Native SDK / Claude Code",
      note: "Native /api/v1/messages pass-through with tool_use & streaming inspection.",
      code: `import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  baseURL: "${root}/api",
  defaultHeaders: { "x-agentgate-id": "${agent.agent_key}" },
});

const msg = await anthropic.messages.create({
  model: "claude-sonnet-4-20250514",
  max_tokens: 512,
  messages: [{ role: "user", content: "Hello Claude via AgentGate!" }],
});`,
    },
    gemini: {
      title: "Google Gemini Native v1beta API / ADK",
      note: "Protects generateContent & streamGenerateContent with functionCall inspection.",
      code: `curl -X POST "${root}/api/v1beta/models/gemini-2.5-flash:generateContent" \\
  -H "Content-Type: application/json" \\
  -H "x-goog-api-key: $GEMINI_API_KEY" \\
  -H "x-agentgate-id: ${agent.agent_key}" \\
  -d '{
    "contents": [{"parts": [{"text": "Hello Gemini via AgentGate!"}]}]
  }'`,
    },
    guard: {
      title: "Universal REST Guard (LangGraph, CrewAI, AutoGen, n8n, Zapier, Python)",
      note: "Check ANY agent action before executing it—even if the agent uses a local LLM or proprietary API.",
      code: `import requests

check = requests.post(
    "${baseUrl}/guard",
    headers={"x-agentgate-id": "${agent.agent_key}"},
    json={
        "tool_name": "refund_payment",
        "arguments": {"order_id": "ORD-99", "amount": 250},
        "content": "Issue customer refund",
        "estimated_cost_usd": 0.01,
    },
)
if check.status_code != 200:
    raise RuntimeError(f"Blocked by AgentGate: {check.json()['error']['code']}")`,
    },
    curl: {
      title: "cURL Quick Test",
      note: "Inspect live X-Protected-By, X-RateLimit-*, and X-AgentGate-Spend-USD headers.",
      code: `curl -i "${baseUrl}/chat/completions" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer $LLM_API_KEY" \\
  -H "x-agentgate-id: ${agent.agent_key}" \\
  -d '{
    "model": "${agent.default_model}",
    "messages": [{"role": "user", "content": "Ping through AgentGate"}]
  }'`,
    },
  };

  async function copyText(text: string, target: "snippet" | "id") {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(target);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Safe no-op
    }
  }

  async function handleRotate() {
    if (!agent) return;
    setRotating(true);
    try {
      const res = await fetch(`/api/agents/${agent.id}/rotate`, { method: "POST" });
      const data = await res.json();
      if (res.ok && data.agent_key) {
        onKeyRotated(agent.id, data.agent_key);
      }
    } finally {
      setRotating(false);
    }
  }

  const activeSnippet = snippets[lang];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="snippet-modal-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClose={() => onClose()}
    >
      <div className="glass-card-strong rounded-3xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-orange-100 px-5 py-4 bg-[#FFF8F2]">
          <div className="flex items-center gap-2.5 min-w-0">
            <Terminal className="w-5 h-5 text-mint shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h1 id="snippet-modal-title" className="text-base sm:text-lg font-bold text-slate-900 truncate">
                Connect {agent.name}
              </h1>
              <p className="text-[11px] text-slate-500 font-mono truncate">
                Any LLM · Antigravity MCP · {PROVIDER_PRESETS[agent.provider].shortLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close snippets"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-orange-100 bg-slate-50 text-slate-600 hover:text-[#C2410C] transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Agent ID Bar */}
          <div className="rounded-xl border border-orange-100 bg-[#FFF8F2] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
                x-agentgate-id
              </div>
              <code className="text-xs font-mono text-mint break-all">
                {agent.agent_key}
              </code>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => copyText(agent.agent_key, "id")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-orange-50 px-3 py-1.5 text-xs font-semibold text-slate-900 transition cursor-pointer"
              >
                {copiedKey === "id" ? <Check className="w-3.5 h-3.5 text-mint" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === "id" ? "Copied" : "Copy ID"}
              </button>
              <button
                type="button"
                onClick={handleRotate}
                disabled={rotating}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber transition cursor-pointer"
              >
                {rotating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                Rotate
              </button>
            </div>
          </div>

          {/* Protocol Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 pb-1">
            {(
              [
                { id: "mcp", label: "Antigravity / MCP" },
                { id: "openai", label: "OpenAI SDK" },
                { id: "responses", label: "Responses" },
                { id: "anthropic", label: "Anthropic" },
                { id: "gemini", label: "Gemini" },
                { id: "guard", label: "Python Guard" },
                { id: "curl", label: "cURL" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLang(item.id)}
                className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer border ${
                  lang === item.id
                    ? "bg-violet border-violet text-white"
                    : "bg-[#FFF8F2] border-orange-100 text-slate-600 hover:text-slate-900"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-slate-900 min-w-0 truncate">
              {activeSnippet.title}
            </div>
            <button
              type="button"
              onClick={() => copyText(activeSnippet.code, "snippet")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet hover:bg-violet-hover px-3.5 py-1.5 text-xs font-semibold text-white transition cursor-pointer shrink-0"
            >
              {copiedKey === "snippet" ? <Check className="w-3.5 h-3.5 text-mint" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === "snippet" ? "Copied!" : "Copy Code"}
            </button>
          </div>

          <pre className="rounded-2xl border border-orange-100 terminal-box p-4 text-xs font-mono leading-relaxed text-zinc-100 overflow-x-auto max-h-64">
            <code>{activeSnippet.code}</code>
          </pre>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            {activeSnippet.note}
          </p>
        </div>
      </div>
    </dialog>
  );
}
