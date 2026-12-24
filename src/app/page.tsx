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
  Sparkles,
  FileCode2,
  Download,
  BookOpen,
  CheckCircle2,
  PlayCircle,
  Cpu,
} from "lucide-react";
import { AgentGateLogo } from "@/components/logo";

export default function HomePage() {
  return (
    <div className="min-h-dvh flex flex-col cyber-grid">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0A0F2C]/85 backdrop-blur-xl safe-top">
        <div className="mx-auto max-w-6xl safe-x pb-3 flex items-center justify-between gap-2 sm:gap-3">
          <Link href="/" className="inline-flex items-center gap-2 sm:gap-2.5 shrink-0">
            <AgentGateLogo size={32} />
            <div className="leading-tight">
              <span className="font-bold tracking-tight text-white text-base sm:text-lg">
                Agent<span className="text-mint">Wall</span>
              </span>
              <span className="hidden sm:block text-[10px] font-mono uppercase tracking-[0.18em] text-ink-subtle">
                AI Shield &amp; Pilot
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div className="hidden md:inline-flex items-center gap-2 rounded-full border border-mint/35 bg-mint/10 px-3 py-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-mint whitespace-nowrap">
              <span className="relative flex h-2 w-2">
                <span className="beacon-ring absolute inline-flex h-full w-full rounded-full bg-mint" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-mint" />
              </span>
              ToS-Safe · Active
            </div>
            <Link
              href="/guide"
              className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-medium text-ink hover:bg-white/10 transition whitespace-nowrap"
            >
              Guide
            </Link>
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-medium text-ink hover:bg-white/10 transition whitespace-nowrap"
            >
              Sign in
            </Link>
            <Link
              href="/login?mode=signup"
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-violet hover:bg-violet-hover px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-[0_0_24px_rgba(123,47,255,0.45)] transition whitespace-nowrap"
            >
              Start Free
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl safe-x py-8 sm:py-14 space-y-14 sm:space-y-20 safe-bottom">
        {/* Hero */}
        <section className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 min-w-0 space-y-5 sm:space-y-6">
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-mint/40 bg-mint/10 px-3 py-1.5 text-[11px] sm:text-xs font-mono text-mint">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">AgentWall v3 · $0 API Keys · 100% ToS-Safe</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight leading-[1.08] text-white">
              One shield for{" "}
              <span className="bg-gradient-to-r from-mint via-[#7CFFD8] to-violet bg-clip-text text-transparent">
                your prompts, code &amp; AI agents.
              </span>
            </h1>

            <p className="text-sm sm:text-lg text-ink-muted max-w-xl leading-relaxed">
              Save your personal Context Vault once and enhance prompts for ChatGPT, Claude, Gemini &amp; Perplexity with{" "}
              <strong className="text-white">zero API keys and zero ban risk</strong>. Run CodeRabbit-style static security reviews locally. Protect Antigravity MCP &amp; 14 LLM APIs with an instant Kill Switch and hard USD caps.
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-1">
              <Link
                href="/login?mode=signup"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet hover:bg-violet-hover px-5 py-3.5 text-sm sm:text-base font-semibold text-white shadow-[0_0_32px_rgba(123,47,255,0.5)] transition"
              >
                Open AgentWall Free
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
              <a
                href="/agentwall-chrome-extension.zip"
                download
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-mint/40 bg-mint/10 hover:bg-mint/20 px-5 py-3.5 text-sm sm:text-base font-semibold text-mint transition"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                Chrome Extension (.zip)
              </a>
              <Link
                href="/guide"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-5 py-3.5 text-sm sm:text-base font-semibold text-ink transition"
              >
                <BookOpen className="w-4 h-4 text-[#c4b5fd] shrink-0" aria-hidden="true" />
                Manual &amp; Demo
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-1 max-w-md">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 min-w-0">
                <div className="font-mono text-sm font-bold text-mint">$0</div>
                <div className="text-[11px] text-ink-subtle leading-tight">API Keys Req.</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 min-w-0">
                <div className="font-mono text-sm font-bold text-[#c4b5fd]">100%</div>
                <div className="text-[11px] text-ink-subtle leading-tight">Human-in-Loop</div>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 min-w-0">
                <div className="font-mono text-sm font-bold text-amber">14+</div>
                <div className="text-[11px] text-ink-subtle leading-tight">AI Platforms</div>
              </div>
            </div>
          </div>

          {/* 1-Line Drop-In Card */}
          <div className="lg:col-span-5 min-w-0">
            <div className="glass-card-strong rounded-2xl overflow-hidden max-w-full">
              <div className="flex items-center justify-between border-b border-white/10 px-4 py-3 bg-[#080C24]/90">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-crimson/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-mint/80" />
                </div>
                <span className="font-mono text-[11px] text-ink-subtle truncate">
                  proxy · mcp · context
                </span>
              </div>
              <pre className="p-4 sm:p-5 text-[11px] sm:text-xs font-mono leading-relaxed text-[#dbeafe] overflow-x-auto max-w-full">
                <code>{`// Zero-API-Key Web Pilot OR BYOK Proxy
const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: "https://<app>/api/v1",
  defaultHeaders: {
    "x-agentgate-id": "ag_live_9f4e...2a1c",
  },
});`}</code>
              </pre>
              <div className="border-t border-white/10 px-4 py-3 bg-mint/[0.06] flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono">
                <span className="text-mint truncate">X-AgentWall-Safe-Mode: HUMAN-IN-LOOP</span>
                <span className="text-ink-subtle shrink-0">ACTIVE</span>
              </div>
            </div>
          </div>
        </section>

        {/* Platform Strip */}
        <section className="glass-card rounded-2xl px-4 py-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-mono text-ink-muted">
          <span className="text-[10px] uppercase tracking-widest text-ink-subtle">Works Safely With</span>
          {["ChatGPT", "Claude", "Gemini", "Perplexity", "Antigravity MCP", "OpenAI", "Groq", "DeepSeek", "OpenRouter"].map(
            (name) => (
              <span key={name} className="inline-flex items-center gap-1.5 text-white/90">
                <span className="h-1.5 w-1.5 rounded-full bg-mint" />
                {name}
              </span>
            )
          )}
        </section>

        {/* Embedded Demo Video */}
        <section className="glass-card-strong rounded-3xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-white min-w-0">
              <PlayCircle className="w-4 h-4 text-mint shrink-0" aria-hidden="true" />
              <span className="truncate">Watch AgentWall Demo (ChatGPT · Claude · Gemini · Perplexity · CodeWall)</span>
            </div>
            <Link
              href="/guide"
              className="inline-flex items-center gap-1 text-xs font-mono text-mint hover:underline shrink-0 whitespace-nowrap"
            >
              Full Instructions
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="bg-[#050819]">
            <video
              controls
              playsInline
              preload="metadata"
              className="w-full max-h-[540px] block"
              src="/agentwall-demo.webm"
            >
              Your browser does not support embedded WebM video.{" "}
              <a href="/agentwall-demo.webm" download className="underline text-mint">
                Download demo video
              </a>
              .
            </video>
          </div>
        </section>

        {/* Core Suites (v3 + v2) */}
        <section className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            {
              icon: Sparkles,
              color: "text-mint",
              title: "Context Pilot ($0 API Keys)",
              desc: "Voice or text → enhanced Power Prompt tailored for ChatGPT, Claude, Gemini, Perplexity, Midjourney & Runway with automatic PII/secret scrubbing.",
            },
            {
              icon: FileCode2,
              color: "text-[#c4b5fd]",
              title: "CodeWall Security Reviewer",
              desc: "CodeRabbit-style static analyzer: 15+ rules catch leaked keys, SQLi, XSS, SSRF, and missing Supabase RLS. Grades A–F with 1-tap AI Fix Prompt.",
            },
            {
              icon: Cpu,
              color: "text-amber",
              title: "Safe Chrome Extension (MV3)",
              desc: "Floating AgentWall pill on ChatGPT, Claude, Gemini & Perplexity. Click-only insert, zero cookie access, never auto-submits or risks bans.",
            },
            {
              icon: OctagonAlert,
              color: "text-crimson",
              title: "Instant Master Kill Switch",
              desc: "Freeze one agent or every agent globally. Immediately returns 403 AGENTGATE_KILL_SWITCH_ACTIVE before touching your LLM provider.",
            },
            {
              icon: Zap,
              color: "text-violet",
              title: "Runaway Loop & Congestion Guard",
              desc: "Atomic Postgres per-minute rate buckets stop retry storms across serverless regions with 429 AGENTGATE_LOOP_DETECTED.",
            },
            {
              icon: DollarSign,
              color: "text-mint",
              title: "Hard Hourly & Daily USD Caps",
              desc: "Real-time token and USD spend tracking per agent across 14 providers plus Antigravity MCP with 429 AGENTGATE_BUDGET_EXCEEDED.",
            },
          ].map((feat) => (
            <div key={feat.title} className="glass-card rounded-2xl p-5 space-y-3 min-w-0">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 border border-white/10">
                <feat.icon className={`w-5 h-5 ${feat.color}`} aria-hidden="true" />
              </div>
              <h2 className="text-base font-bold text-white">{feat.title}</h2>
              <p className="text-sm text-ink-muted leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </section>

        {/* Zero-Suspension & Free-Tier Guarantee */}
        <section className="glass-card rounded-3xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="h-10 w-10 rounded-xl bg-mint/10 border border-mint/30 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5 text-mint" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-white">
                  100% ToS-Safe, Legal-Safe &amp; $0 Forever Stack
                </h2>
                <p className="text-xs sm:text-sm text-ink-muted mt-0.5">
                  Built on Vercel Free + Supabase Free with strict Postgres RLS across all 14 tables and pass-through BYOK memory-only proxying.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <Link
                href="/login?mode=signup"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white text-[#0A0F2C] hover:bg-mint transition px-4 py-2.5 text-sm font-bold whitespace-nowrap"
              >
                <Terminal className="w-4 h-4" />
                Launch Free
              </Link>
              <Link
                href="/guide"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 transition px-4 py-2.5 text-sm font-semibold text-white whitespace-nowrap"
              >
                Read Safety Guide
              </Link>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3 text-xs text-[#d1fae5]">
            {[
              "Never auto-clicks Send or presses Enter on any AI website",
              "Never reads cookies, sessions, tokens, or private chat history",
              "Never stores your LLM API keys — redacted before DB logs",
            ].map((item) => (
              <div key={item} className="rounded-xl border border-mint/25 bg-mint/[0.05] px-3.5 py-2.5 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-mint shrink-0 mt-0.5" aria-hidden="true" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom CTA Strip */}
        <section className="glass-card rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Activity className="w-5 h-5 text-mint shrink-0" aria-hidden="true" />
            <span className="text-xs sm:text-sm text-ink-muted">
              Already have a repo? Deploy your own AgentWall clone on Vercel Free in 1 click.
            </span>
          </div>
          <a
            href="https://vercel.com/new/import?s=https://github.com/ksraj20009/Agent"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-violet hover:bg-violet-hover px-4 py-2 text-xs sm:text-sm font-semibold text-white whitespace-nowrap"
          >
            Deploy on Vercel Free
            <ArrowRight className="w-3.5 h-3.5" />
          </a>
        </section>
      </main>

      <footer className="border-t border-white/10 py-6 safe-x">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ink-subtle font-mono text-center sm:text-left">
          <span>AgentWall v3 · Compatible with AgentGate Firewall Headers</span>
          <span>100% ToS-Safe · Zero-Key Web Pilot · Next.js · Supabase</span>
        </div>
      </footer>
    </div>
  );
}
