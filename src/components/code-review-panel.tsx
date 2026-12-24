"use client";

import { useState } from "react";
import {
  FileCode2,
  ShieldCheck,
  AlertTriangle,
  Copy,
  Check,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import type { ReviewFinding, ReviewSeverity } from "@/lib/code-reviewer";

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
  CRITICAL: "bg-crimson/20 border-crimson/60 text-crimson",
  HIGH: "bg-amber/20 border-amber/60 text-amber",
  MEDIUM: "bg-violet/20 border-violet/50 text-[#cbb4ff]",
  LOW: "bg-white/10 border-white/20 text-ink-muted",
};

export function CodeReviewPanel({
  initialReviews,
  onNotify,
}: {
  initialReviews: SavedCodeReview[];
  onNotify: (kind: "mint" | "crimson", msg: string) => void;
}) {
  const [reviews, setReviews] = useState<SavedCodeReview[]>(initialReviews);
  const [title, setTitle] = useState("PR / File Review");
  const [language, setLanguage] = useState("typescript");
  const [code, setCode] = useState("");
  const [activeReview, setActiveReview] = useState<SavedCodeReview | null>(initialReviews[0] ?? null);
  const [markdownReport, setMarkdownReport] = useState("");
  const [busy, setBusy] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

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
      <form onSubmit={runReview} className="glass-card rounded-2xl p-5 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <FileCode2 className="w-5 h-5 text-mint" aria-hidden="true" />
              CodeWall Reviewer (CodeRabbit-Style · Zero API Keys)
            </h2>
            <p className="text-xs text-ink-muted">
              Detects hardcoded secrets, SQLi, XSS, command injection, SSRF, missing Supabase RLS, empty catches, weak crypto, and TypeScript risks—instantly and free.
            </p>
          </div>
          <label className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-2 text-xs font-semibold text-white cursor-pointer self-start">
            <Upload className="w-3.5 h-3.5 text-mint" />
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
            className="sm:col-span-2 rounded-xl border border-white/15 bg-[#080C24]/90 px-3 py-2 text-xs text-white"
          />
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="rounded-xl border border-white/15 bg-[#080C24] px-3 py-2 text-xs text-white"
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
          className="w-full rounded-xl border border-white/15 bg-[#06091E] p-3.5 text-xs font-mono text-[#dbeafe] placeholder:text-ink-subtle focus:border-violet focus:outline-none"
        />

        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-xl bg-violet hover:bg-violet-hover px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
          Run Instant Security &amp; Quality Review
        </button>
      </form>

      {/* Active Review Report */}
      {activeReview && (
        <section className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div
                className={`h-14 w-14 rounded-2xl border flex flex-col items-center justify-center font-mono font-extrabold ${
                  activeReview.grade === "A" || activeReview.grade === "B"
                    ? "border-mint/55 bg-mint/15 text-mint"
                    : activeReview.grade === "C"
                    ? "border-amber/55 bg-amber/15 text-amber"
                    : "border-crimson/60 bg-crimson/15 text-crimson"
                }`}
              >
                <span className="text-xl leading-none">{activeReview.grade}</span>
                <span className="text-[10px]">{activeReview.score}/100</span>
              </div>
              <div>
                <h3 className="text-base font-bold text-white">{activeReview.title}</h3>
                <p className="text-xs text-ink-muted">{activeReview.summary}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => copy(activeReview.fix_prompt, "fix")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-mint text-[#0A0F2C] px-3 py-2 text-xs font-bold cursor-pointer"
              >
                {copiedKey === "fix" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedKey === "fix" ? "Copied Fix Prompt!" : "Copy AI Fix Prompt"}
              </button>
              {markdownReport && (
                <button
                  type="button"
                  onClick={() => copy(markdownReport, "md")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  {copiedKey === "md" ? <Check className="w-3.5 h-3.5 text-mint" /> : <Copy className="w-3.5 h-3.5" />}
                  PR Markdown
                </button>
              )}
            </div>
          </div>

          {activeReview.findings.length === 0 ? (
            <div className="rounded-xl border border-mint/35 bg-mint/10 p-4 text-sm text-mint flex items-center gap-2">
              <ShieldCheck className="w-5 h-5" />
              Zero static security, privacy, or reliability issues found.
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeReview.findings.map((f) => (
                <div key={f.id} className="rounded-xl border border-white/10 bg-[#080C24]/90 p-3.5 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-mono font-bold ${SEV_CLS[f.severity]}`}>
                      {f.severity}
                    </span>
                    <span className="text-[11px] font-mono text-ink-subtle">Line {f.line} · {f.category}</span>
                    <span className="text-xs font-bold text-white flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber" />
                      {f.title}
                    </span>
                  </div>
                  <pre className="rounded-lg bg-black/35 px-2.5 py-1.5 text-[11px] font-mono text-[#fca5a5] overflow-x-auto">
                    <code>{f.excerpt}</code>
                  </pre>
                  <p className="text-xs text-ink-muted">{f.explanation}</p>
                  <p className="text-xs text-mint">Fix: {f.fix}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* History */}
      {reviews.length > 0 && (
        <div className="glass-card rounded-2xl p-4 space-y-2">
          <h3 className="text-xs font-mono uppercase tracking-wider text-ink-subtle">Recent Reviews</h3>
          <div className="divide-y divide-white/[0.06]">
            {reviews.slice(0, 8).map((r) => (
              <div key={r.id} className="flex items-center justify-between gap-2 py-2 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveReview(r)}
                  className="text-left flex items-center gap-2 min-w-0 hover:text-mint cursor-pointer"
                >
                  <span className="font-mono font-bold text-white">{r.grade} ({r.score})</span>
                  <span className="truncate text-ink-muted">{r.title}</span>
                </button>
                <button
                  type="button"
                  onClick={() => removeReview(r.id)}
                  aria-label="Delete review"
                  className="text-ink-subtle hover:text-crimson cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
