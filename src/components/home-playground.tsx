"use client";

import { useEffect, useState } from "react";
import { ShieldAlert, KeyRound, Repeat, Play, CheckCircle2, Loader2, ArrowRight } from "lucide-react";
import Link from "next/link";

interface PlaygroundResult {
  blocked: boolean;
  http_status: number;
  rule: string;
  label?: string;
  message: string;
  sanitized?: string;
  pii_redacted?: number;
  saved_usd?: number;
  latency_ms: number;
  headers: Record<string, string>;
}

interface GlobalStats {
  total_requests: number;
  total_blocked: number;
  total_cached: number;
  est_saved_usd: number;
  public_agents: number;
}

export function HomePlayground() {
  const [stats, setStats] = useState<GlobalStats | null>(null);
  const [input, setInput] = useState("");
  const [running, setRunning] = useState<string | null>(null);
  const [result, setResult] = useState<PlaygroundResult | null>(null);

  useEffect(() => {
    fetch("/api/public/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setStats(d as GlobalStats);
      })
      .catch(() => {});
  }, []);

  async function runScenario(scenario: "injection" | "secret" | "loop" | "custom") {
    setRunning(scenario);
    try {
      const res = await fetch("/api/public/playground", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario, input: scenario === "custom" ? input : "" }),
      });
      const data = await res.json();
      if (res.ok) setResult(data as PlaygroundResult);
    } finally {
      setRunning(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Real Global Stats Bar (Zero Fake Numbers) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Live Requests Guarded", value: stats ? Number(stats.total_requests || 0).toLocaleString() : "—", accent: "text-ink" },
          { label: "Threats Blocked", value: stats ? Number(stats.total_blocked || 0).toLocaleString() : "—", accent: "text-brand" },
          { label: "Dollars Saved (DB)", value: stats ? `$${Number(stats.est_saved_usd || 0).toFixed(2)}` : "—", accent: "text-mint" },
          { label: "Cache Hits Saved", value: stats ? Number(stats.total_cached || 0).toLocaleString() : "—", accent: "text-brand" },
        ].map((item) => (
          <div key={item.label} className="glass-card rounded-2xl px-4 py-3 text-left">
            <div className="text-[10px] font-mono uppercase tracking-wider text-ink-subtle">{item.label}</div>
            <div className={`text-xl font-black font-mono tabular mt-0.5 ${item.accent}`}>{item.value}</div>
          </div>
        ))}
      </div>

      {/* Interactive No-Login Firewall Playground */}
      <div className="glass-card-orange rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-brand">
              <span className="h-2 w-2 rounded-full bg-brand animate-pulse" />
              Live No-Login Firewall Playground
            </span>
            <h2 className="text-lg sm:text-xl font-black text-ink mt-1">
              Break our live firewall in 3 seconds
            </h2>
          </div>
          <span className="text-[11px] font-mono text-ink-muted">POST /api/public/playground</span>
        </div>

        <div className="grid sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            disabled={running !== null}
            onClick={() => runScenario("injection")}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-brand/50 bg-brand/15 hover:bg-brand/25 px-4 py-3 text-xs sm:text-sm font-bold text-ink transition cursor-pointer"
          >
            {running === "injection" ? <Loader2 className="w-4 h-4 animate-spin text-brand" /> : <ShieldAlert className="w-4 h-4 text-brand" />}
            Test Prompt Injection
          </button>
          <button
            type="button"
            disabled={running !== null}
            onClick={() => runScenario("secret")}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-crimson/50 bg-crimson/12 hover:bg-crimson/20 px-4 py-3 text-xs sm:text-sm font-bold text-ink transition cursor-pointer"
          >
            {running === "secret" ? <Loader2 className="w-4 h-4 animate-spin text-crimson" /> : <KeyRound className="w-4 h-4 text-crimson" />}
            Test Secret Leak
          </button>
          <button
            type="button"
            disabled={running !== null}
            onClick={() => runScenario("loop")}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border border-amber/50 bg-amber/12 hover:bg-amber/20 px-4 py-3 text-xs sm:text-sm font-bold text-ink transition cursor-pointer"
          >
            {running === "loop" ? <Loader2 className="w-4 h-4 animate-spin text-amber" /> : <Repeat className="w-4 h-4 text-amber" />}
            Test Runaway Loop
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Or paste any prompt, email, Aadhaar, API key, or Base64 jailbreak..."
            className="flex-1 rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-xs sm:text-sm font-mono text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none"
          />
          <button
            type="button"
            disabled={running !== null || !input.trim()}
            onClick={() => runScenario("custom")}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl btn-orange disabled:opacity-50 px-5 py-2.5 text-xs sm:text-sm font-bold cursor-pointer shrink-0"
          >
            <Play className="w-3.5 h-3.5" />
            Run Live Check
          </button>
        </div>

        {result && (
          <div className="terminal-box rounded-2xl p-4 space-y-3 text-xs font-mono">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {result.blocked ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-crimson/20 border border-crimson/50 px-2.5 py-0.5 text-crimson font-bold">
                    HTTP {result.http_status} · BLOCKED
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-mint/20 border border-mint/50 px-2.5 py-0.5 text-mint font-bold">
                    <CheckCircle2 className="w-3 h-3" /> HTTP {result.http_status} · ALLOWED
                  </span>
                )}
                <span className="text-brand font-bold">{result.rule}</span>
              </div>
              <span className="text-zinc-400">{result.latency_ms} ms</span>
            </div>
            <p className="text-zinc-100 font-sans text-sm">{result.message}</p>
            <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-white/10">
              <div>
                <div className="text-[10px] uppercase text-zinc-400 mb-1">Response Headers</div>
                <pre className="text-[11px] text-emerald-300 overflow-x-auto">
                  {Object.entries(result.headers)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join("\n")}
                </pre>
              </div>
              {result.sanitized && (
                <div>
                  <div className="text-[10px] uppercase text-zinc-400 mb-1">Sanitized Output</div>
                  <pre className="text-[11px] text-amber-300 whitespace-pre-wrap break-all">
                    {result.sanitized}
                  </pre>
                </div>
              )}
            </div>
            <div className="flex justify-end pt-1">
              <Link href="/login?mode=signup" className="inline-flex items-center gap-1 text-brand hover:underline text-xs font-sans font-bold">
                Protect your own agent in 30 seconds <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
