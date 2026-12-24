"use client";

import { useState, useMemo } from "react";
import {
  ShieldCheck,
  Sparkles,
  FileCode2,
  Copy,
  Check,
  AlertTriangle,
  KeyRound,
  XCircle,
  CheckCircle2,
} from "lucide-react";
import { enhancePromptWithContext, type TargetPlatform } from "@/lib/context-engine";
import { runCodeReview } from "@/lib/code-reviewer";
import { scanEnvFile } from "@/lib/env-scanner";

const DEFAULT_PROMPT =
  "hey build login for my app call +91-9876543210 or raj@startup.in key sk-proj-99a88b77c66d55e44";

const DEFAULT_CODE = `const apiKey = "sk-live-1234567890abcdef123456";
const sql = "SELECT * FROM users WHERE id = " + req.query.id;
el.innerHTML = userInput;
CREATE TABLE orders (id uuid primary key);`;

const DEFAULT_ENV = `NEXT_PUBLIC_SUPABASE_URL=https://demo.supabase.co
NEXT_PUBLIC_OPENAI_API_KEY=sk-proj-99a88b77c66d55e44
DB_PASSWORD=12345
DATABASE_URL=postgresql://admin:supersecret@db.host.com:5432/prod`;

export function LiveMiniSandbox() {
  const [mode, setMode] = useState<"prompt" | "code" | "env">("prompt");
  const [platform, setPlatform] = useState<TargetPlatform>("chatgpt");
  const [promptInput, setPromptInput] = useState(DEFAULT_PROMPT);
  const [codeInput, setCodeInput] = useState(DEFAULT_CODE);
  const [envInput, setEnvInput] = useState(DEFAULT_ENV);
  const [copied, setCopied] = useState(false);

  const enhanced = useMemo(
    () =>
      enhancePromptWithContext(
        promptInput || DEFAULT_PROMPT,
        {
          display_role: "Solo Founder",
          goals: "Ship safe, $0-cost product fast",
          tech_stack: "Next.js, Tailwind, Supabase RLS",
          brand_voice: "Plain English, sharp",
          constraints: "Mobile-first, zero fake data, strict security",
          image_video_style: "Crisp white & orange studio lighting",
          memory_notes: [],
          auto_pii_scrub: true,
        },
        platform
      ),
    [promptInput, platform]
  );

  const codeResult = useMemo(() => runCodeReview(codeInput || " ", "snippet.ts", "typescript"), [codeInput]);
  const envResult = useMemo(() => scanEnvFile(envInput || ""), [envInput]);

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Safe fallback
    }
  }

  return (
    <section className="glass-card-strong rounded-3xl overflow-hidden">
      <div className="bg-gradient-to-r from-[#FF4D00] via-[#FF6E00] to-[#FF9500] px-5 py-4 text-white flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider font-bold text-orange-100">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            100% Client-Side · Zero Signup · Nothing Leaves Your Browser
          </span>
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight mt-0.5">
            Try AgentWall Live Right Now
          </h2>
        </div>

        <div className="inline-flex rounded-xl bg-white/15 p-1 border border-white/25 backdrop-blur-sm">
          {(
            [
              { id: "prompt", label: "Prompt + PII", icon: Sparkles },
              { id: "code", label: "CodeWall", icon: FileCode2 },
              { id: "env", label: "EnvGuard", icon: KeyRound },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMode(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 sm:px-3 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                mode === t.id ? "bg-white text-[#C2410C] shadow-sm" : "text-white hover:bg-white/10"
              }`}
            >
              <t.icon className="w-3.5 h-3.5 shrink-0" />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5 sm:p-6 bg-white">
        {mode === "prompt" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["chatgpt", "claude", "gemini", "perplexity", "antigravity"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPlatform(p)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize border transition cursor-pointer ${
                    platform === p
                      ? "bg-[#FFF2E8] border-[#FF5500] text-[#C2410C]"
                      : "bg-slate-50 border-slate-200 text-slate-600 hover:border-orange-300"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="rounded-2xl border-2 border-red-200 bg-red-50/50 p-4 space-y-2.5 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase text-red-700">
                    <XCircle className="w-4 h-4 shrink-0" />
                    Without AgentWall
                  </span>
                  <span className="text-[11px] font-mono font-semibold text-red-600">
                    {enhanced.piiRedactedCount} leak(s) exposed
                  </span>
                </div>
                <textarea
                  value={promptInput}
                  onChange={(e) => setPromptInput(e.target.value)}
                  rows={6}
                  aria-label="Raw prompt to test"
                  className="w-full rounded-xl border border-red-200 bg-white p-3 text-xs font-mono text-slate-800 focus:border-[#FF5500] focus:outline-none focus:ring-2 focus:ring-orange-200"
                />
              </div>

              <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/50 p-4 space-y-2.5 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase text-emerald-700">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    With AgentWall Shield
                  </span>
                  <span className="rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-[10px] font-mono font-bold">
                    Score {enhanced.qualityScore}/100 · {enhanced.piiRedactedCount} scrubbed
                  </span>
                </div>
                <pre className="terminal-box rounded-xl p-3 text-[11px] font-mono whitespace-pre-wrap max-h-40 overflow-y-auto">
                  {enhanced.enhancedPrompt}
                </pre>
                <button
                  type="button"
                  onClick={() => copyText(enhanced.enhancedPrompt)}
                  className="inline-flex items-center gap-1.5 rounded-xl btn-orange px-3.5 py-2 text-xs font-bold cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? "Copied Safe Prompt!" : "Copy Protected Prompt"}
                </button>
              </div>
            </div>
          </div>
        )}

        {mode === "code" && (
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2 min-w-0">
              <label className="text-[11px] font-mono font-bold uppercase text-slate-500">
                Paste code or PR snippet
              </label>
              <textarea
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
                rows={7}
                aria-label="Code snippet to review"
                className="w-full terminal-box rounded-xl p-3 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </div>

            <div className="space-y-3 min-w-0">
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-orange-200 bg-[#FFF8F2] p-3.5">
                <div>
                  <div className="text-xs font-bold text-slate-900">{codeResult.summary}</div>
                  <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                    {codeResult.criticalCount} critical finding(s) · secrets redacted
                  </div>
                </div>
                <span
                  className={`h-12 w-12 rounded-2xl flex items-center justify-center font-mono text-2xl font-black shrink-0 ${
                    codeResult.grade === "A" || codeResult.grade === "B"
                      ? "bg-emerald-600 text-white"
                      : codeResult.grade === "C"
                      ? "bg-amber-500 text-white"
                      : "bg-red-600 text-white"
                  }`}
                >
                  {codeResult.grade}
                </span>
              </div>

              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {codeResult.findings.map((f, i) => (
                  <div
                    key={`${f.id}-${i}`}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900">{f.title}</span>
                      <span className="text-slate-500 font-mono text-[10px] ml-1.5">L{f.line}</span>
                    </div>
                    <span
                      className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                        f.severity === "CRITICAL"
                          ? "bg-red-100 text-red-700"
                          : f.severity === "HIGH"
                          ? "bg-orange-100 text-orange-700"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {f.severity}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => copyText(codeResult.fixPrompt)}
                className="inline-flex items-center gap-1.5 rounded-xl btn-orange px-3.5 py-2 text-xs font-bold cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Copied AI Fix Prompt!" : "Copy 1-Tap AI Fix Prompt"}
              </button>
            </div>
          </div>
        )}

        {mode === "env" && (
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-2 min-w-0">
              <label className="text-[11px] font-mono font-bold uppercase text-slate-500">
                Paste .env file (checked locally, never uploaded)
              </label>
              <textarea
                value={envInput}
                onChange={(e) => setEnvInput(e.target.value)}
                rows={7}
                aria-label="Env file content to scan"
                className="w-full terminal-box rounded-xl p-3 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-orange-400"
              />
            </div>

            <div className="space-y-3 min-w-0">
              <div className="rounded-2xl border border-orange-200 bg-[#FFF8F2] p-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <AlertTriangle className="w-4 h-4 text-[#FF5500] shrink-0" />
                  <span>{envResult.summary}</span>
                </div>
                <span className="rounded-lg bg-[#FF5500] text-white font-mono text-xs font-black px-2.5 py-1 shrink-0">
                  {envResult.grade}
                </span>
              </div>

              <div className="space-y-1.5 max-h-24 overflow-y-auto">
                {envResult.findings.map((f, i) => (
                  <div key={`${f.key}-${i}`} className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-[11px] text-red-900">
                    <strong className="font-mono">{f.key}</strong> (L{f.line}): {f.issue}
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-bold uppercase text-emerald-700">
                    Safe .env.example Generated
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(envResult.safeExample)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#C2410C] hover:underline cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? "Copied!" : "Copy .env.example"}
                  </button>
                </div>
                <pre className="terminal-box rounded-xl p-2.5 text-[11px] font-mono whitespace-pre-wrap max-h-24 overflow-y-auto">
                  {envResult.safeExample}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
