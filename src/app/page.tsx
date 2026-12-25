import Link from "next/link";
import {
  ArrowRight,
  ShieldCheck,
  OctagonAlert,
  Repeat,
  KeyRound,
  EyeOff,
  DatabaseZap,
  GitBranch,
  CheckCircle2,
  Wrench,
  BookOpen,
  BadgeCheck,
  HeartHandshake,
  Play,
} from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { HomePlayground } from "@/components/home-playground";
import { SavingsCalculator } from "@/components/savings-calculator";

export default function HomePage() {
  const bento = [
    {
      icon: OctagonAlert,
      title: "Red Master Kill Switch",
      desc: "Freeze every agent globally or individually in 1 tap. Immediate HTTP 403 before calling the LLM.",
      tag: "HTTP 403",
    },
    {
      icon: Repeat,
      title: "Runaway Loop & Budget Caps",
      desc: "Hard per-minute RPM, hourly velocity, and daily USD spend caps. Auto-downgrade model at 80%.",
      tag: "HTTP 429",
    },
    {
      icon: KeyRound,
      title: "Secret & API Key Blocker",
      desc: "Instantly stops OpenAI, Anthropic, GitHub, AWS, Google, Stripe, Slack, and Supabase keys from leaking.",
      tag: "ZERO LEAKS",
    },
    {
      icon: EyeOff,
      title: "Zero-Latency PII Redactor",
      desc: "Scrubs emails, phones, cards, SSNs, Aadhaar, and PAN before your prompt ever hits an upstream provider.",
      tag: "IN-FLIGHT",
    },
    {
      icon: DatabaseZap,
      title: "Exact Response Cache",
      desc: "SHA-256 deterministic response cache serves repeated prompts in milliseconds at $0 token cost.",
      tag: "100% SAVED",
    },
    {
      icon: GitBranch,
      title: "Auto-Fallback Routing",
      desc: "OpenAI 500 or 429 at 2 AM? Automatically fails over to Groq, OpenRouter, DeepSeek, or custom URL.",
      tag: "UPTIME",
    },
  ];

  const routeLinks = [
    { href: "/dashboard", label: "Command Center", desc: "KPIs, kill switch, alerts", icon: ShieldCheck },
    { href: "/tools", label: "Free AI Security Tools", desc: "10 client-side mini-tools", icon: Wrench },
    { href: "/docs", label: "1-Line Integration Docs", desc: "OpenAI, LangChain, CrewAI, MCP", icon: BookOpen },
    { href: "/free", label: "Free Forever ($0 Catch)", desc: "BYOK architecture proof", icon: HeartHandshake },
  ];

  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      <SiteHeader active="/" />

      <main className="flex-1 safe-x">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl pt-10 sm:pt-14 pb-10 space-y-8 cyber-grid">
          <div className="text-center max-w-4xl mx-auto space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-brand/40 bg-brand/12 px-3.5 py-1 text-[11px] font-mono font-bold uppercase tracking-wider text-brand">
              <span className="relative flex h-2 w-2">
                <span className="beacon-ring absolute inline-flex h-full w-full rounded-full bg-brand opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-brand" />
              </span>
              Free Forever · Zero Key Storage · BYOK Proxy
            </div>

            <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[1.05] text-ink">
              The 100% Free Runtime{" "}
              <span className="brand-grad-text">Firewall &amp; Multi-Agent</span>{" "}
              Studio
            </h1>

            <p className="text-base sm:text-lg text-ink-muted max-w-2xl mx-auto leading-relaxed">
              Sit between any AI agent and OpenAI, Groq, OpenRouter, DeepSeek, Anthropic, Gemini, or MCP. Run dual-agent workflows, stop runaway loops, secret leaks, prompt injections, and rogue tool calls in 1 line.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                href="/login?mode=signup"
                className="min-h-11 inline-flex items-center gap-2 rounded-2xl btn-orange px-6 py-3.5 text-sm sm:text-base font-extrabold"
              >
                Launch Free AgentWall
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/workflows"
                className="min-h-11 inline-flex items-center gap-2 rounded-2xl border border-brand/45 bg-brand/10 hover:bg-brand/20 px-6 py-3.5 text-sm sm:text-base font-bold text-brand transition"
              >
                <GitBranch className="w-4 h-4" />
                Run 2 Agents Now
              </Link>
              <Link
                href="/tools"
                className="min-h-11 inline-flex items-center gap-2 rounded-2xl border border-line bg-surface hover:border-brand/60 px-6 py-3.5 text-sm sm:text-base font-bold text-ink transition"
              >
                <Wrench className="w-4 h-4 text-brand" />
                Free Tools Hub
              </Link>
            </div>
          </div>

          {/* Dual-Agent Firewall Pipeline Diagram */}
          <div className="glass-card rounded-3xl p-4 sm:p-5 border border-brand/25">
            <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-line">
              <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-brand">
                Live Architecture · AgentWall v7 Pipeline
              </span>
              <span className="text-[10px] font-mono text-mint font-bold uppercase">
                X-Protected-By: AgentWall-Firewall
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
              <div className="rounded-2xl border border-line bg-canvas p-3.5 space-y-1">
                <div className="text-[10px] font-mono uppercase text-ink-subtle">Step 01</div>
                <div className="text-sm font-black text-ink">Agent A · Builder</div>
                <p className="text-[11px] text-ink-muted">Drafts code, plan, or tool call prompt.</p>
              </div>
              <div className="rounded-2xl border border-brand/50 bg-brand/10 p-3.5 space-y-1 shadow-[0_0_24px_rgba(255,90,31,0.12)]">
                <div className="text-[10px] font-mono uppercase text-brand font-bold">AgentWall Shield</div>
                <div className="text-sm font-black text-ink">Inline Inspection</div>
                <p className="text-[11px] text-ink-muted">Kill Switch · Loop Cap · Secret &amp; PII Scrub.</p>
              </div>
              <div className="rounded-2xl border border-line bg-canvas p-3.5 space-y-1">
                <div className="text-[10px] font-mono uppercase text-ink-subtle">Step 02</div>
                <div className="text-sm font-black text-ink">Agent B · Reviewer</div>
                <p className="text-[11px] text-ink-muted">Audits sanitized output in parallel or sequence.</p>
              </div>
              <div className="rounded-2xl border border-mint/40 bg-mint/8 p-3.5 space-y-1">
                <div className="text-[10px] font-mono uppercase text-mint font-bold">Verified Output</div>
                <div className="text-sm font-black text-ink">Task Monitor &amp; Ledger</div>
                <p className="text-[11px] text-ink-muted">Full audit trail, tokens, cost &amp; 1-tap approvals.</p>
              </div>
            </div>
          </div>

          <HomePlayground />
        </section>

        {/* 1-Line Before vs After */}
        <section className="mx-auto max-w-6xl py-10 space-y-5">
          <div className="text-center space-y-2">
            <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-brand">
              1-Line Drop-In Proxy
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-ink">
              Before vs. After AgentWall
            </h2>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            <div className="glass-card-crimson rounded-3xl p-5 space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold text-crimson">
                <span>BEFORE — UNPROTECTED</span>
                <span>$200/hr Loop Risk</span>
              </div>
              <pre className="terminal-box rounded-2xl p-4 text-xs font-mono text-zinc-200 overflow-x-auto max-w-full">
{`const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  // No kill switch. No budget cap.
  // No PII scrubber. No secret guard.
});`}
              </pre>
            </div>

            <div className="glass-card-orange rounded-3xl p-5 space-y-3 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold text-mint">
                <span>AFTER — PROTECTED BY AGENTWALL</span>
                <span>403 · 429 · Cache</span>
              </div>
              <pre className="terminal-box rounded-2xl p-4 text-xs font-mono text-emerald-300 overflow-x-auto max-w-full">
{`const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: "https://your-domain/api/v1",
  defaultHeaders: { "x-agentwall-id": "ag_live_..." },
});`}
              </pre>
            </div>
          </div>
        </section>

        {/* Feature Bento Grid */}
        <section className="mx-auto max-w-6xl py-10 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-brand">
                Runtime Defense Stack
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-ink mt-1">
                Every shield you need, built in
              </h2>
            </div>
            <Link href="/docs" className="text-sm font-bold text-brand hover:underline inline-flex items-center gap-1">
              Read 1-Line Integration Docs <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {bento.map((f) => (
              <div key={f.title} className="glass-card rounded-2xl p-5 space-y-3 hover:border-brand/50 transition">
                <div className="flex items-center justify-between">
                  <div className="h-10 w-10 rounded-xl bg-brand/12 border border-brand/35 flex items-center justify-center">
                    <f.icon className="w-5 h-5 text-brand" />
                  </div>
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-mint bg-mint/12 border border-mint/30 px-2 py-0.5 rounded-full">
                    {f.tag}
                  </span>
                </div>
                <h3 className="text-base font-bold text-ink">{f.title}</h3>
                <p className="text-xs text-ink-muted leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* High-Contrast Floating White Manifesto Card */}
        <section className="mx-auto max-w-6xl py-8">
          <div className="floating-white-card rounded-3xl p-6 sm:p-10 grid lg:grid-cols-5 gap-6 items-center">
            <div className="lg:col-span-3 space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FF5A1F]/12 text-[#D35400] px-3 py-1 text-[11px] font-mono font-black uppercase">
                <BadgeCheck className="w-3.5 h-3.5" /> Free Forever — $0 Catch
              </div>
              <h2 className="text-2xl sm:text-4xl font-black tracking-tight text-[#0B0D12]">
                Why charge $50k/yr for an enterprise AI firewall?
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                AgentWall runs on lightweight, zero-latency edge rules and pass-through BYOK routing. Your LLM API key passes straight through in memory and is never stored, logged, or exposed.
              </p>
              <div className="flex flex-wrap gap-2 pt-1 text-xs font-semibold text-[#0B0D12]">
                {["Zero LLM Markup", "Zero Key Storage", "Tenant-Isolated Data", "100% ToS-Safe"].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1 bg-slate-100 rounded-full px-3 py-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {item}
                  </span>
                ))}
              </div>
            </div>
            <div className="lg:col-span-2 grid grid-cols-2 gap-3">
              {routeLinks.map((r) => (
                <Link
                  key={r.href}
                  href={r.href}
                  className="rounded-2xl border border-slate-200 bg-slate-50 hover:border-[#FF5A1F] p-3.5 transition space-y-1"
                >
                  <r.icon className="w-4 h-4 text-[#FF5A1F]" />
                  <div className="text-xs font-black text-[#0B0D12]">{r.label}</div>
                  <div className="text-[11px] text-slate-500">{r.desc}</div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Interactive Calculator + Demo Video */}
        <section className="mx-auto max-w-6xl py-8 grid lg:grid-cols-2 gap-6 items-start">
          <SavingsCalculator />
          <div className="glass-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-mono font-bold text-brand uppercase">
                <Play className="w-3.5 h-3.5" /> 49s Live Demo Video
              </div>
              <a href="/agentwall-chrome-extension.zip" download className="text-xs font-bold text-mint hover:underline">
                Download MV3 Extension (.zip)
              </a>
            </div>
            <video
              controls
              preload="metadata"
              playsInline
              className="w-full rounded-2xl border border-line bg-black aspect-video"
            >
              <source src="/agentwall-demo.webm" type="video/webm" />
            </video>
            <p className="text-xs text-ink-muted">
              Watch AgentWall connect to Antigravity MCP, Claude Code, OpenCode, and zero-API-key web AI workflows.
            </p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
