"use client";

import { useState, useMemo } from "react";
import {
  FileCode2,
  ShieldCheck,
  AlertTriangle,
  Copy,
  Check,
  Loader2,
  Trash2,
  Upload,
  KeyRound,
} from "lucide-react";
import type { ReviewFinding, ReviewSeverity } from "@/lib/code-reviewer";
import { scanEnvFile } from "@/lib/env-scanner";

export interface SavedCodeReview {
  id: string;
  title: string;
  language: string;
  score: number;
  grade: string;
  findings_count: number;
  critical_count: number;
  findings: ReviewFinding[];
  summary: string;
  fix_prompt: string;
  created_at: string;
}

const SEV_CLS: Record<ReviewSeverity, string> = {
  CRITICAL: "bg-red-100 border-red-300 text-red-700",
  HIGH: "bg-orange-100 border-orange-300 text-[#C2410C]",
  MEDIUM: "bg-amber-100 border-amber-300 text-amber-800",
  LOW: "bg-slate-100 border-slate-300 text-slate-700",
};

export function CodeReviewPanel({
  initialReviews,
  onNotify,
}: {
  initialReviews: SavedCodeReview[];
  onNotify: (kind: "mint" | "crimson", msg: string) => void;
}) {
  const [subMode, setSubMode] = useState<"code" | "env">("code");
  const [reviews, setReviews] = useState<SavedCodeReview[]>(initialReviews);
  const [title, setTitle] = useState("PR / File Review");
  const [language, setLanguage] = useState("typescript");
  const [code, setCode] = useState("");
  const [activeReview, setActiveReview] = useState<SavedCodeReview | null>(initialReviews[0] ?? null);
  const [markdownReport, setMarkdownReport] = useState("");
  const [busy, setBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // EnvGuard state (100% local, never uploaded!)
  const [envText, setEnvText] = useState(
    `NEXT_PUBLIC_SUPABASE_URL=https://example.supabase.co\nNEXT_PUBLIC_OPENAI_API_KEY=sk-proj-99a88b77c66d55e44\nDB_PASSWORD=12345`
  );
  const envResult = useMemo(() => scanEnvFile(envText), [envText]);

  async function runReview(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim() || "Code Review", language, code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Review failed.");
      const saved = data.review as SavedCodeReview;
      setReviews((prev) => [saved, ...prev]);
      setActiveReview(saved);
      setMarkdownReport(data.markdown_report ?? "");
      onNotify(saved.critical_count > 0 ? "crimson" : "mint", saved.summary);
    } catch (err) {
      onNotify("crimson", err instanceof Error ? err.message : "Could not run review.");
    } finally {
      setBusy(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    if (file.name.includes(".env")) {
      setSubMode("env");
      setEnvText(text.slice(0, 60000));
      return;
    }
    setCode(text.slice(0, 99000));
    setTitle(file.name);
    if (file.name.endsWith(".py")) setLanguage("python");
    else if (file.name.endsWith(".sql")) setLanguage("sql");
    else if (file.name.endsWith(".go")) setLanguage("go");
    else setLanguage("typescript");
  }

  async function copy(text: string, key: string) {
    await navigator.clipboard.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
    onNotify("mint", "Copied to clipboard!");
  }

  async function removeReview(id: string) {
    const res = await fetch(`/api/review?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setReviews((prev) => prev.filter((r) => r.id !== id));
      if (activeReview?.id === id) setActiveReview(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="inline-flex rounded-xl bg-[#FFF2E8] p-1 border border-orange-200">
        <button
          type="button"
          onClick={() => setSubMode("code")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer transition ${
            subMode === "code" ? "btn-orange" : "text-slate-700 hover:text-[#C2410C]"
          }`}
        >
          <FileCode2 className="w-3.5 h-3.5" />
          CodeWall Reviewer
        </button>
        <button
          type="button"
          onClick={() => setSubMode("env")}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold cursor-pointer transition ${
            subMode === "env" ? "btn-orange" : "text-slate-700 hover:text-[#C2410C]"
          }`}
        >
          <KeyRound className="w-3.5 h-3.5" />
          EnvGuard (.env Leak Scan)
        </button>
      </div>

      {subMode === "env" ? (
        <section className="glass-card-strong rounded-3xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-extrabold text-slate-950 flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#FF5500]" />
                EnvGuard — Zero-Upload .env Leak Scanner
              </h2>
              <p className="text-xs text-slate-600">
                Flags live API keys, dangerous <code className="font-mono text-[#C2410C]">NEXT_PUBLIC_</code> secrets, and weak passwords — 100% locally in your browser.
              </p>
            </div>
            <span
              className={`h-12 w-12 rounded-2xl flex items-center justify-center font-mono text-xl font-black text-white ${
                envResult.grade === "A" || envResult.grade === "B"
                  ? "bg-emerald-600"
                  : envResult.grade === "C"
                  ? "bg-amber-500"
                  : "bg-red-600"
              }`}
            >
              {envResult.grade}
            </span>
          </div>

          <textarea
            rows={6}
            value={envText}
            onChange={(e) => setEnvText(e.target.value)}
            className="w-full terminal-box rounded-2xl p-4 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-orange-400"
          />

          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-900">{envResult.summary}</div>
            {envResult.findings.map((f, i) => (
              <div
                key={`${f.key}-${i}`}
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs space-y-1"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="rounded-md bg-red-600 text-white px-2 py-0.5 text-[10px] font-mono font-bold">
                    {f.severity}
                  </span>
                  <code className="font-mono font-bold text-red-950">{f.key}</code>
                  <span className="text-[11px] font-mono text-slate-500">Line {f.line}</span>
                </div>
                <p className="text-red-900">{f.issue}</p>
                <p className="text-emerald-800 font-semibold">Fix: {f.fix}</p>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold uppercase text-emerald-700">
                Safe .env.example Output
              </span>
              <button
                type="button"
                onClick={() => copy(envResult.safeExample, "envex")}
                className="inline-flex items-center gap-1.5 rounded-xl btn-orange px-3.5 py-2 text-xs font-bold cursor-pointer"
              >
                {copiedKey === "envex" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === "envex" ? "Copied!" : "Copy .env.example"}
              </button>
            </div>
            <pre className="terminal-box rounded-xl p-3 text-xs font-mono whitespace-pre-wrap overflow-x-auto">
              {envResult.safeExample}
            </pre>
          </div>
        </section>
      ) : (
        <>
          <form onSubmit={runReview} className="glass-card rounded-3xl p-5 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-slate-950 flex items-center gap-2">
                  <FileCode2 className="w-5 h-5 text-[#FF5500]" aria-hidden="true" />
                  CodeWall Reviewer (CodeRabbit-Style · $0 API Keys)
                </h2>
                <p className="text-xs text-slate-600">
                  Detects hardcoded secrets, SQLi, XSS, command injection, SSRF, missing Supabase RLS, empty catches &amp; weak crypto.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 rounded-xl border border-orange-300 bg-[#FFF2E8] hover:bg-orange-100 px-3 py-2 text-xs font-bold text-[#C2410C] cursor-pointer self-start shrink-0">
                <Upload className="w-3.5 h-3.5" />
                Upload File
                <input type="file" onChange={handleFileUpload} className="hidden" />
              </label>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="PR or filename"
                className="sm:col-span-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#FF5500] focus:outline-none"
              />
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[#FF5500] focus:outline-none"
              >
                <option value="typescript">TypeScript / JS / React</option>
                <option value="python">Python</option>
                <option value="sql">SQL / Supabase</option>
                <option value="go">Go / Rust / Other</option>
                <option value="diff">Git Diff</option>
              </select>
            </div>

            <textarea
              rows={7}
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Paste code or git diff here (secrets are automatically redacted before saving)..."
              className="w-full terminal-box rounded-2xl p-3.5 text-xs font-mono placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-orange-400"
            />

            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-2 rounded-xl btn-orange px-5 py-2.5 text-sm font-bold cursor-pointer"
            >
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              Run Instant Security &amp; Quality Review
            </button>
          </form>

          {activeReview && (
            <section className="glass-card-strong rounded-3xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <div
                    className={`h-14 w-14 rounded-2xl border-2 flex flex-col items-center justify-center font-mono font-black shrink-0 ${
                      activeReview.grade === "A" || activeReview.grade === "B"
                        ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                        : activeReview.grade === "C"
                        ? "border-amber-300 bg-amber-50 text-amber-800"
                        : "border-red-300 bg-red-50 text-red-700"
                    }`}
                  >
                    <span className="text-xl leading-none">{activeReview.grade}</span>
                    <span className="text-[10px]">{activeReview.score}/100</span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold text-slate-950 truncate">{activeReview.title}</h3>
                    <p className="text-xs text-slate-600">{activeReview.summary}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => copy(activeReview.fix_prompt, "fix")}
                    className="inline-flex items-center gap-1.5 rounded-xl btn-orange px-3.5 py-2 text-xs font-bold cursor-pointer"
                  >
                    {copiedKey === "fix" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === "fix" ? "Copied Fix Prompt!" : "Copy AI Fix Prompt"}
                  </button>
                  {markdownReport && (
                    <button
                      type="button"
                      onClick={() => copy(markdownReport, "md")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-800 cursor-pointer"
                    >
                      {copiedKey === "md" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      PR Markdown
                    </button>
                  )}
                </div>
              </div>

              {activeReview.findings.length === 0 ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 font-semibold flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5" />
                  Zero static security, privacy, or reliability issues found.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {activeReview.findings.map((f) => (
                    <div key={f.id} className="rounded-2xl border border-orange-100 bg-[#FFF8F2] p-3.5 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-mono font-bold ${SEV_CLS[f.severity]}`}>
                          {f.severity}
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">Line {f.line} · {f.category}</span>
                        <span className="text-xs font-extrabold text-slate-950 flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 text-[#FF5500]" />
                          {f.title}
                        </span>
                      </div>
                      <pre className="terminal-box rounded-lg px-2.5 py-1.5 text-[11px] font-mono text-red-300 overflow-x-auto">
                        <code>{f.excerpt}</code>
                      </pre>
                      <p className="text-xs text-slate-700">{f.explanation}</p>
                      <p className="text-xs text-emerald-700 font-semibold">Fix: {f.fix}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {reviews.length > 0 && (
            <div className="glass-card rounded-2xl p-4 space-y-2">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500">Recent Reviews</h3>
              <div className="divide-y divide-orange-100">
                {reviews.slice(0, 8).map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setActiveReview(r)}
                      className="text-left flex items-center gap-2 min-w-0 hover:text-[#C2410C] cursor-pointer"
                    >
                      <span className="font-mono font-black text-slate-900">{r.grade} ({r.score})</span>
                      <span className="truncate text-slate-600">{r.title}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => removeReview(r.id)}
                      aria-label="Delete review"
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
