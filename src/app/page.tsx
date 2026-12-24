import Link from "next/link";
import {
  ShieldCheck,
  Zap,
  DollarSign,
  Lock,
  Activity,
  ArrowRight,
  Terminal,
  OctagonAlert,
} from "lucide-react";
import { AgentGateLogo } from "@/components/logo";

export default function HomePage() {
  return (
    <div className="min-h-dvh flex flex-col cyber-grid">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0A0F2C]/80 backdrop-blur-xl safe-top">
        <div className="mx-auto max-w-6xl safe-x pb-3 flex items-center justify-between gap-3 flex-wrap">
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <AgentGateLogo size={34} />
            <div className="leading-tight">
              <span className="font-bold tracking-tight text-white text-lg">
                Agent<span className="text-mint">Gate</span>
              </span>
              <span className="hidden sm:block text-[10px] font-mono uppercase tracking-[0.2em] text-ink-subtle">
                Runtime Firewall
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="hidden sm:inline-flex items-center gap-2 rounded-full border border-mint/35 bg-mint/10 px-3 py-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-mint whitespace-nowrap">
              <span className="relative flex h-2 w-2">
                <span className="beacon-ring absolute inline-flex h-full w-full rounded-full bg-mint" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-mint" />
              </span>
              Firewall Active
            </div>
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium text-ink hover:bg-white/10 transition whitespace-nowrap"
            >
              Sign in
            </Link>
            <Link
              href="/login?mode=signup"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-violet hover:bg-violet-hover px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-[0_0_24px_rgba(123,47,255,0.45)] transition whitespace-nowrap"
            >
              Launch Free
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl safe-x py-8 sm:py-16 safe-bottom">
        {/* Hero */}
        <section className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 min-w-0 space-y-5 sm:space-y-6">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-violet/40 bg-violet/15 px-3 py-1.5 text-[11px] sm:text-xs font-mono text-[#cbb4ff]">
              <ShieldCheck className="w-3.5 h-3.5 text-mint shrink-0" aria-hidden="true" />
              <span className="truncate">Universal v2 · Any LLM · Antigravity MCP · $0 Markup</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08] text-white">
              Stop runaway AI agents{" "}
              <span className="bg-gradient-to-r from-mint via-[#7CFFD8] to-violet bg-clip-text text-transparent">
                before they drain your card.
              </span>
            </h1>

            <p className="text-sm sm:text-lg text-ink-muted max-w-xl leading-relaxed">
              Compatible with OpenAI, Anthropic Claude, Google Gemini, OpenRouter, Groq, DeepSeek, Mistral, xAI, and Antigravity MCP—enforcing congestion rate-limits, hourly &amp; daily USD caps, prompt-injection &amp; PII shields, and a one-tap crimson kill switch.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <Link
                href="/login?mode=signup"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet hover:bg-violet-hover px-6 py-3.5 text-sm sm:text-base font-semibold text-white shadow-[0_0_32px_rgba(123,47,255,0.5)] transition"
              >
                Open Control Plane
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-6 py-3.5 text-sm sm:text-base font-semibold text-ink transition"
              >
                <Terminal className="w-4 h-4 text-mint shrink-0" aria-hidden="true" />
                Sign In to Dashboard
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-2 max-w-md">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 min-w-0">
                <div className="font-mono text-sm font-bold text-mint">403</div>
                <div className="text-[11px] text-ink-subtle leading-tight">Kill Switch</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 min-w-0">
                <div className="font-mono text-sm font-bold text-[#c4b5fd]">429</div>
                <div className="text-[11px] text-ink-subtle leading-tight">Cap &amp; Loop</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 min-w-0">
                <div className="font-mono text-sm font-bold text-amber">HOLD</div>
                <div className="text-[11px] text-ink-subtle leading-tight">Tool Gate</div>
              </div>
            </div>
          </div>

          {/* 1-Line Drop-In Code Card */}
          <div className="lg:col-span-5 min-w-0">
            <div className="glass-card-strong rounded-2xl overflow-hidden max-w-full">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 bg-[#080C24]/90">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-crimson/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-mint/80" />
                </div>
                <span className="font-mono text-[11px] text-ink-subtle">
                  drop-in proxy.ts
                </span>
              </div>
              <pre className="p-4 sm:p-5 text-[11px] sm:text-xs font-mono leading-relaxed text-[#dbeafe] overflow-x-auto max-w-full">
                <code>{`import OpenAI from "openai";

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: "https://<app>/api/v1",
  defaultHeaders: {
    "x-agentgate-id": "ag_live_9f4e...2a1c",
  },
});`}</code>
              </pre>
              <div className="border-t border-white/10 px-4 py-3 bg-mint/[0.06] flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono">
                <span className="text-mint truncate">X-Protected-By: AgentGate-Firewall</span>
                <span className="text-ink-subtle shrink-0">ALLOWED</span>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Grid */}
        <section className="mt-16 sm:mt-24 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: OctagonAlert,
              color: "text-crimson",
              title: "Instant Kill Switch",
              desc: "Freeze one agent or every agent globally. Immediately returns 403 AGENTGATE_KILL_SWITCH_ACTIVE before touching your LLM provider.",
            },
            {
              icon: Zap,
              color: "text-violet",
              title: "Runaway Loop Guard",
              desc: "Atomic Postgres per-minute rate buckets work across serverless regions and stop retry storms with 429 AGENTGATE_LOOP_DETECTED.",
            },
            {
              icon: DollarSign,
              color: "text-mint",
              title: "Hard Daily USD Caps",
              desc: "Real-time token and USD spend tracking per agent. Hits your cap and blocks further calls with 429 AGENTGATE_BUDGET_EXCEEDED.",
            },
            {
              icon: Lock,
              color: "text-amber",
              title: "High-Risk Tool Gate",
              desc: "Intercepts delete_, refund_, transfer_, and drop_table calls incoming and outgoing, queuing them in Pending Approvals.",
            },
          ].map((feat) => (
            <div key={feat.title} className="glass-card rounded-2xl p-5 space-y-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 border border-white/10">
                <feat.icon className={`w-5 h-5 ${feat.color}`} aria-hidden="true" />
              </div>
              <h2 className="text-base font-bold text-white">{feat.title}</h2>
              <p className="text-sm text-ink-muted leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </section>

        {/* Free-tier & Zero-Storage Guarantee */}
        <section className="mt-10 glass-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="h-10 w-10 rounded-xl bg-mint/10 border border-mint/30 flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5 text-mint" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold text-white">
                Zero-Storage BYOK + Strict Postgres RLS
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
                Your LLM API keys pass through in memory and are redacted before logging. Every table enforces Supabase Row Level Security so users only ever see their own agents and ledger.
              </p>
            </div>
          </div>
          <Link
            href="/login?mode=signup"
            className="shrink-0 inline-flex items-center justify-center rounded-xl bg-white text-[#0A0F2C] hover:bg-mint transition px-5 py-2.5 text-sm font-bold"
          >
            Start Protecting Agents
          </Link>
        </section>
      </main>

      <footer className="border-t border-white/10 py-6 safe-x">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ink-subtle font-mono">
          <span>AgentGate Runtime Firewall · X-Protected-By: AgentGate-Firewall</span>
          <span>Free-Tier Architecture: Next.js · Vercel · Supabase</span>
        </div>
      </footer>
    </div>
  );
}
