"use client";

import { useEffect, useRef, useState } from "react";
import { X, Copy, Check, Terminal, RefreshCw, Loader2 } from "lucide-react";
import type { AgentWithSpend } from "@/lib/types";
import { PROVIDER_PRESETS } from "@/lib/providers";

type SnippetLang = "node" | "python" | "curl";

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
  const [lang, setLang] = useState<SnippetLang>("node");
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

  const baseUrl = `${origin || "https://your-domain.vercel.app"}/api/v1`;
  const keyPlaceholder = PROVIDER_PRESETS[agent.provider].keyPlaceholder;

  const snippets: Record<SnippetLang, string> = {
    node: `import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.LLM_API_KEY, // ${keyPlaceholder} (never stored)
  baseURL: "${baseUrl}",
  defaultHeaders: { "x-agentgate-id": "${agent.agent_key}" },
});

const res = await openai.chat.completions.create({
  model: "${agent.default_model}",
  messages: [{ role: "user", content: "Hello from ${agent.name}" }],
});`,
    python: `from openai import OpenAI
import os

client = OpenAI(
    api_key=os.environ["LLM_API_KEY"],  # ${keyPlaceholder}
    base_url="${baseUrl}",
    default_headers={"x-agentgate-id": "${agent.agent_key}"},
)

res = client.chat.completions.create(
    model="${agent.default_model}",
    messages=[{"role": "user", "content": "Hello from ${agent.name}"}],
)`,
    curl: `curl -i "${baseUrl}/chat/completions" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer $LLM_API_KEY" \\
  -H "x-agentgate-id: ${agent.agent_key}" \\
  -d '{
    "model": "${agent.default_model}",
    "messages": [{"role": "user", "content": "Ping through AgentGate"}]
  }'`,
  };

  async function copyText(text: string, target: "snippet" | "id") {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(target);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard fallback omitted safely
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
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4 bg-[#080C24]/90">
          <div className="flex items-center gap-2.5 min-w-0">
            <Terminal className="w-5 h-5 text-mint shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h1 id="snippet-modal-title" className="text-base sm:text-lg font-bold text-white truncate">
                Integrate {agent.name}
              </h1>
              <p className="text-[11px] text-ink-subtle font-mono truncate">
                Upstream: {PROVIDER_PRESETS[agent.provider].label}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close snippets"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-ink-muted hover:text-white transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Agent ID Bar */}
          <div className="rounded-xl border border-white/10 bg-[#080C24] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="text-[10px] font-mono uppercase tracking-wider text-ink-subtle">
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
              >
                {copiedKey === "id" ? (
                  <Check className="w-3.5 h-3.5 text-mint" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                {copiedKey === "id" ? "Copied" : "Copy ID"}
              </button>
              <button
                type="button"
                onClick={handleRotate}
                disabled={rotating}
                title="Rotate Agent ID"
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber/35 bg-amber/10 hover:bg-amber/20 px-3 py-1.5 text-xs font-semibold text-amber transition cursor-pointer"
              >
                {rotating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                Rotate
              </button>
            </div>
          </div>

          {/* Language Switcher */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div role="tablist" aria-label="Snippet language" className="inline-flex rounded-xl bg-[#080C24] p-1 border border-white/10">
              {(
                [
                  { id: "node", label: "OpenAI SDK" },
                  { id: "python", label: "Python" },
                  { id: "curl", label: "cURL" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={lang === item.id}
                  onClick={() => setLang(item.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    lang === item.id
                      ? "bg-violet text-white"
                      : "text-ink-muted hover:text-white"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => copyText(snippets[lang], "snippet")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-violet hover:bg-violet-hover px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer"
            >
              {copiedKey === "snippet" ? (
                <Check className="w-3.5 h-3.5 text-mint" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {copiedKey === "snippet" ? "Copied Snippet!" : "Copy Code"}
            </button>
          </div>

          <pre className="rounded-2xl border border-white/10 bg-[#06091E] p-4 text-xs font-mono leading-relaxed text-[#dbeafe] overflow-x-auto max-h-72">
            <code>{snippets[lang]}</code>
          </pre>

          <p className="text-[11px] text-ink-subtle leading-relaxed">
            Your LLM provider API key passes through in memory only—AgentGate never writes it to Postgres, logs, or browser storage.
          </p>
        </div>
      </div>
    </dialog>
  );
}
