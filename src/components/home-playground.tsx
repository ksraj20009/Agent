"use client";

import { useEffect, useState } from "react";
import { ShieldAlert, KeyRound, Repeat, Play, CheckCircle2, Loader2, ArrowRight, Terminal } from "lucide-react";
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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
    setErrorMsg(null);
    try {
      const res = await fetch("/api/public/playground", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenario, input: scenario === "custom" ? input : "" }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data) {
        setResult(data as PlaygroundResult);
      } else {
        setErrorMsg(data?.error ?? `Check failed (HTTP ${res.status}). Please try again.`);
      }
    } catch {
      setErrorMsg("Could not reach the firewall sandbox endpoint.");
    } finally {
      setRunning(null);
    }
  }

  const scenarios = [
    { id: "injection" as const, label: "Prompt Injection", icon: ShieldAlert },
    { id: "secret" as const, label: "Secret Leak", icon: KeyRound },
    { id: "loop" as const, label: "Runaway Loop", icon: Repeat },
  ];

  return (
    <div className="space-y-6">
      {/* Live Firewall Playground Panel */}
      <div className="rounded-2xl border border-line bg-surface shadow-[var(--ag-elevated-shadow)] overflow-hidden max-w-4xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 border-b border-line bg-subtle/60">
          <div className="flex items-center gap-2 text-xs font-medium text-ink">
            <Terminal className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
            <span>Interactive firewall check</span>
            <span className="text-ink-subtle">· No login required</span>
          </div>
          <code className="text-[11px] font-mono text-ink-subtle">POST /api/public/playground</code>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-ink-subtle mr-1">Try a preset:</span>
            {scenarios.map((s) => {
              const Icon = s.icon;
              const isLoading = running === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={running !== null}
                  onClick={() => runScenario(s.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas hover:border-brand/50 hover:text-ink px-3 py-1.5 text-xs font-medium text-ink-muted transition cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-brand" aria-hidden="true" />
                  ) : (
                    <Icon className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
                  )}
                  {s.label}
                </button>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (input.trim() && !running) void runScenario("custom");
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              aria-label="Test prompt or payload"
              placeholder="Paste any prompt, email, Aadhaar, API key, or Base64 payload..."
              className="flex-1 rounded-lg border border-line bg-canvas px-3.5 py-2 text-[13px] font-mono text-ink placeholder:text-ink-subtle focus:border-brand focus:outline-none transition"
            />
            <button
              type="submit"
              disabled={running !== null || !input.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg btn-orange disabled:opacity-45 px-4 py-2 text-[13px] font-medium cursor-pointer shrink-0"
            >
              {running === "custom" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              Inspect
            </button>
          </form>

          {errorMsg && (
            <div role="alert" className="rounded-lg border border-crimson/35 bg-crimson/10 px-3.5 py-2.5 text-xs text-crimson">
              {errorMsg}
            </div>
          )}

          {result ? (
            <div className="terminal-box rounded-xl p-4 space-y-3 text-xs font-mono">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 flex-wrap">
                  {result.blocked ? (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-crimson/15 border border-crimson/35 px-2 py-0.5 text-red-400 font-semibold">
                      <ShieldAlert className="w-3 h-3" aria-hidden="true" />
                      {result.http_status} Blocked
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-mint/15 border border-mint/35 px-2 py-0.5 text-emerald-400 font-semibold">
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                      {result.http_status} Allowed
                    </span>
                  )}
                  <span className="text-zinc-300 font-medium">{result.rule}</span>
                </div>
                <span className="text-zinc-500 tabular">{result.latency_ms} ms</span>
              </div>

              <p className="text-zinc-200 font-sans text-[13px] leading-relaxed">{result.message}</p>

              <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-white/10">
                <div className="min-w-0">
                  <div className="text-[10px] font-sans uppercase tracking-wider text-zinc-500 mb-1.5">
                    Response headers
                  </div>
                  <pre className="text-[11px] leading-relaxed text-emerald-300/90 overflow-x-auto">
                    {Object.entries(result.headers)
                      .map(([k, v]) => `${k}: ${v}`)
                      .join("\n")}
                  </pre>
                </div>
                {result.sanitized && (
                  <div className="min-w-0">
                    <div className="text-[10px] font-sans uppercase tracking-wider text-zinc-500 mb-1.5">
                      Sanitized payload
                    </div>
                    <pre className="text-[11px] leading-relaxed text-amber-300/90 whitespace-pre-wrap break-all">
                      {result.sanitized}
                    </pre>
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-1">
                <Link
                  href="/login?mode=signup"
                  className="inline-flex items-center gap-1 text-orange-400 hover:text-orange-300 text-xs font-sans font-medium transition"
                >
                  Protect your own agent free <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-line bg-subtle/40 px-4 py-3 text-xs text-ink-subtle flex items-center justify-between gap-2">
              <span>Pick a preset attack or paste text above to inspect live headers and rules.</span>
              <span className="hidden sm:inline font-mono text-[11px]">~2ms edge check</span>
            </div>
          )}
        </div>
      </div>

      {/* Subtle Live Telemetry Strip */}
      <div className="max-w-4xl mx-auto rounded-2xl border border-line bg-surface/60 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-line overflow-hidden">
        {[
          { label: "Requests guarded", value: stats ? Number(stats.total_requests || 0).toLocaleString() : "—" },
          { label: "Threats blocked", value: stats ? Number(stats.total_blocked || 0).toLocaleString() : "—" },
          { label: "Cache hits saved", value: stats ? Number(stats.total_cached || 0).toLocaleString() : "—" },
          { label: "Estimated saved", value: stats ? `$${Number(stats.est_saved_usd || 0).toFixed(2)}` : "—" },
        ].map((item) => (
          <div key={item.label} className="px-5 py-3.5 text-center sm:text-left">
            <div className="text-[11px] text-ink-subtle">{item.label}</div>
            <div className="text-lg font-semibold font-mono tabular text-ink mt-0.5">{item.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
