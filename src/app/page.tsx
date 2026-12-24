import Link from "next/link";
import {
  ShieldCheck,
  Zap,
  Lock,
  ArrowRight,
  OctagonAlert,
  Sparkles,
  FileCode2,
  Download,
  BookOpen,
  CheckCircle2,
  XCircle,
  PlayCircle,
  Plug,
  Cpu,
  KeyRound,
} from "lucide-react";
import { AgentGateLogo } from "@/components/logo";
import { LiveMiniSandbox } from "@/components/live-mini-sandbox";

export default function HomePage() {
  return (
    <div className="min-h-dvh flex flex-col cyber-grid">
      {/* Crisp White & Orange Sticky Navbar */}
      <header className="sticky top-0 z-30 border-b border-orange-100 bg-white/90 backdrop-blur-xl safe-top">
        <div className="mx-auto max-w-6xl safe-x pb-3 flex items-center justify-between gap-2 sm:gap-3">
          <Link href="/" className="inline-flex items-center gap-2 sm:gap-2.5 shrink-0">
            <AgentGateLogo size={34} />
            <div className="leading-tight">
              <span className="font-black tracking-tight text-slate-950 text-base sm:text-lg">
                Agent<span className="text-[#FF5500]">Wall</span>
              </span>
              <span className="hidden sm:block text-[10px] font-mono font-bold uppercase tracking-[0.16em] text-slate-500">
                Security Firewall
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div className="hidden md:inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-700 whitespace-nowrap">
              <span className="relative flex h-2 w-2">
                <span className="beacon-ring absolute inline-flex h-full w-full rounded-full bg-emerald-500" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
              </span>
              Firewall Live · ToS-Safe
            </div>
            <Link
              href="/guide"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:border-orange-300 hover:text-[#C2410C] transition whitespace-nowrap"
            >
              Guide
            </Link>
            <Link
              href="/login"
              className="hidden sm:inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:border-orange-300 hover:text-[#C2410C] transition whitespace-nowrap"
            >
              Sign in
            </Link>
            <Link
              href="/login?mode=signup"
              className="inline-flex items-center justify-center gap-1 rounded-xl btn-orange px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold whitespace-nowrap"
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
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#FFBA8C] bg-[#FFF2E8] px-3.5 py-1.5 text-[11px] sm:text-xs font-mono font-bold text-[#C2410C]">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#FF5500]" aria-hidden="true" />
              <span className="truncate">MCP Firewall · CodeWall · EnvGuard · $0 Free Forever</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.7rem] font-black tracking-tight leading-[1.04] text-slate-950">
              Put a hard wall between{" "}
              <span className="brand-grad-text">every AI &amp; your money.</span>
            </h1>

            <p className="text-sm sm:text-lg text-slate-600 max-w-xl leading-relaxed">
              Connect <strong className="text-slate-900">Antigravity, Claude Code, OpenCode, Cursor</strong> or 14 LLM APIs in 1 line to stop runaway loops, database wipes, and leaked API keys. Plus a <strong className="text-slate-900">zero-API-key, zero-ban</strong> Prompt Shield for ChatGPT, Claude, Gemini &amp; Perplexity.
            </p>

            <div className="flex flex-col sm:flex-row flex-wrap gap-3 pt-1">
              <Link
                href="/login?mode=signup"
                className="inline-flex items-center justify-center gap-2 rounded-xl btn-orange px-6 py-3.5 text-sm sm:text-base font-bold"
              >
                Open Control Plane
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </Link>
              <a
                href="/agentwall-chrome-extension.zip"
                download
                className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#FF5500] bg-white hover:bg-[#FFF2E8] px-5 py-3.5 text-sm sm:text-base font-bold text-[#C2410C] transition"
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                Chrome Extension (.zip)
              </a>
              <Link
                href="/guide"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-5 py-3.5 text-sm sm:text-base font-semibold text-slate-700 transition"
              >
                <BookOpen className="w-4 h-4 text-[#FF5500] shrink-0" aria-hidden="true" />
                Guide &amp; Demo
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-1 max-w-md">
              <div className="rounded-2xl border border-orange-200 bg-white px-3.5 py-3 min-w-0 shadow-sm">
                <div className="font-mono text-base font-black text-[#FF5500]">403</div>
                <div className="text-[11px] font-semibold text-slate-500 leading-tight">Kill Switch</div>
              </div>
              <div className="rounded-2xl border border-orange-200 bg-white px-3.5 py-3 min-w-0 shadow-sm">
                <div className="font-mono text-base font-black text-slate-900">429</div>
                <div className="text-[11px] font-semibold text-slate-500 leading-tight">Loop / $ Cap</div>
              </div>
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-3 min-w-0 shadow-sm">
                <div className="font-mono text-base font-black text-emerald-700">$0</div>
                <div className="text-[11px] font-semibold text-emerald-700 leading-tight">Web Pilot</div>
              </div>
            </div>
          </div>

          {/* High-Contrast Carbon Connector Card */}
          <div className="lg:col-span-5 min-w-0">
            <div className="rounded-3xl overflow-hidden shadow-[0_24px_60px_-20px_rgba(255,85,0,0.32)] border-2 border-[#FFBA8C] terminal-box max-w-full">
              <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3 bg-zinc-900">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
                  <span className="h-2.5 w-2.5 rounded-full bg-orange-400" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                </div>
                <span className="font-mono text-[11px] text-orange-300 font-semibold">
                  mcp_config.json
                </span>
              </div>
              <pre className="p-4 sm:p-5 text-[11px] sm:text-xs font-mono leading-relaxed text-zinc-100 overflow-x-auto max-w-full">
                <code>{`{
  "mcpServers": {
    "agentwall-firewall": {
      "url": "https://<app>/api/v1/mcp",
      "headers": {
        "x-agentgate-id": "ag_live_9f4e...2a1c"
      }
    }
  }
}`}</code>
              </pre>
              <div className="border-t border-zinc-800 px-4 py-3 bg-[#FF5500]/15 flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono">
                <span className="text-orange-300 font-bold truncate">Antigravity · Claude Code · OpenCode</span>
                <span className="text-emerald-400 font-bold shrink-0">ACTIVE</span>
              </div>
            </div>
          </div>
        </section>

        {/* Platform Strip */}
        <section className="glass-card rounded-2xl px-4 py-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2.5 text-xs font-mono font-semibold text-slate-700">
          <span className="text-[10px] uppercase tracking-widest text-[#FF5500] font-black">
            Works With
          </span>
          {[
            "Antigravity MCP",
            "Claude Code",
            "OpenCode",
            "Cursor",
            "ChatGPT",
            "Claude",
            "Gemini",
            "Perplexity",
            "OpenAI",
            "Groq",
            "DeepSeek",
          ].map((name) => (
            <span key={name} className="inline-flex items-center gap-1.5 text-slate-900">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF5500]" />
              {name}
            </span>
          ))}
        </section>

        {/* Extended Demo Video */}
        <section className="glass-card-strong rounded-3xl overflow-hidden">
          <div className="px-5 py-4 border-b border-orange-100 bg-[#FFF8F2] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 min-w-0">
              <PlayCircle className="w-5 h-5 text-[#FF5500] shrink-0" aria-hidden="true" />
              <span className="truncate">
                Official Demo: Connecting MCP + Without vs. With AgentWall
              </span>
            </div>
            <Link
              href="/guide"
              className="inline-flex items-center gap-1 text-xs font-mono font-bold text-[#C2410C] hover:underline shrink-0 whitespace-nowrap"
            >
              Full Manual
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="bg-[#141417]">
            <video
              controls
              playsInline
              preload="metadata"
              className="w-full max-h-[560px] block"
              src="/agentwall-demo.webm"
            >
              Your browser does not support embedded WebM video.{" "}
              <a href="/agentwall-demo.webm" download className="underline text-orange-400">
                Download demo video
              </a>
              .
            </video>
          </div>
        </section>

        {/* Zero-Signup Live Sandbox */}
        <LiveMiniSandbox />

        {/* Without vs With Snapshot */}
        <section className="grid md:grid-cols-2 gap-4">
          <div className="rounded-3xl border-2 border-red-200 bg-red-50/70 p-6 space-y-3 min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 text-white px-3 py-1 text-[10px] font-mono font-bold uppercase">
              <XCircle className="w-3.5 h-3.5" />
              Without AgentWall Connector
            </span>
            <h2 className="text-xl font-extrabold text-slate-950">Blind Execution &amp; Surprise Bills</h2>
            <ul className="space-y-2 text-sm text-red-950">
              {[
                "Retry loops burn ₹4,000+ overnight while you sleep",
                "Agents run drop_table, delete_, or refund_ without asking",
                "Hardcoded API keys & NEXT_PUBLIC_ secrets slip into GitHub",
                "Emails, phones & tokens pasted straight into web LLMs",
              ].map((txt) => (
                <li key={txt} className="flex items-start gap-2">
                  <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{txt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border-2 border-[#FF8A00] bg-gradient-to-br from-[#FFF7F0] to-white p-6 space-y-3 min-w-0 shadow-[0_14px_40px_-20px_rgba(255,85,0,0.3)]">
            <span className="inline-flex items-center gap-1.5 rounded-full brand-grad text-white px-3 py-1 text-[10px] font-mono font-bold uppercase">
              <CheckCircle2 className="w-3.5 h-3.5" />
              With AgentWall Connector
            </span>
            <h2 className="text-xl font-extrabold text-slate-950">Hard Caps, Instant Approvals &amp; Zero Leaks</h2>
            <ul className="space-y-2 text-sm text-slate-800">
              {[
                "Atomic RPM loop guard + hourly/daily USD caps return HTTP 429",
                "Risky tools wait inside Pending Approvals (Approve / Reject)",
                "CodeWall + EnvGuard catch secrets & SQLi before commit (Grade A–F)",
                "1-tap red Master Kill Switch freezes every agent with HTTP 403",
              ].map((txt) => (
                <li key={txt} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{txt}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Core Suites Grid */}
        <section className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: Plug,
              title: "Connectors Hub",
              desc: "Download-ready configs for Antigravity, Claude Code, OpenCode, Cursor, Claude Desktop & Gemini + live MCP ping test.",
            },
            {
              icon: Sparkles,
              title: "Context Pilot ($0)",
              desc: "12+ one-tap Prompt Studio templates, voice input, Context Vault, PII scrubbing & Reply-to-Memory loop.",
            },
            {
              icon: FileCode2,
              title: "CodeWall Reviewer",
              desc: "CodeRabbit-style static scan for 15+ vulnerabilities, secret redaction, Markdown PR reports & AI Fix Prompts.",
            },
            {
              icon: KeyRound,
              title: "EnvGuard Scanner",
              desc: "Catches exposed keys, NEXT_PUBLIC_ secret leaks & weak DB passwords and exports a clean .env.example.",
            },
            {
              icon: OctagonAlert,
              title: "Master Kill Switch",
              desc: "One-tap crimson switch halts OpenAI, Anthropic, Gemini, MCP & REST Guard instantly with HTTP 403.",
            },
            {
              icon: Zap,
              title: "Loop & Rate Guard",
              desc: "Atomic Postgres per-minute buckets stop runaway retry storms across regions with HTTP 429.",
            },
            {
              icon: Cpu,
              title: "Safe Extension MV3",
              desc: "Floating orange AgentWall pill on ChatGPT, Claude, Gemini & Perplexity. Human-in-loop only, zero bans.",
            },
            {
              icon: Lock,
              title: "Strict Supabase RLS",
              desc: "14 isolated Postgres tables, zero stored LLM API keys, HMAC-SHA256 webhooks & immutable audit log.",
            },
          ].map((feat) => (
            <div key={feat.title} className="glass-card rounded-2xl p-5 space-y-2.5 min-w-0 hover:border-[#FFBA8C] transition">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF2E8] border border-[#FFD4B8]">
                <feat.icon className="w-5 h-5 text-[#FF5500]" aria-hidden="true" />
              </div>
              <h2 className="text-base font-extrabold text-slate-950">{feat.title}</h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </section>

        {/* Orange Gradient Final CTA Banner */}
        <section className="rounded-3xl brand-grad p-6 sm:p-10 text-white shadow-[0_24px_60px_-20px_rgba(255,85,0,0.45)] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-mono font-bold uppercase">
              <ShieldCheck className="w-3.5 h-3.5" />
              100% Free-Tier Stack · Zero Capital Required
            </span>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
              Deploy your own AgentWall in 60 seconds on Vercel Free.
            </h2>
            <p className="text-sm text-orange-50">
              Built on Next.js 16 + Supabase Free (14 RLS tables). No credit card required for Context Pilot, CodeWall, EnvGuard, or Chrome Extension.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/login?mode=signup"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white text-[#C2410C] hover:bg-orange-50 px-5 py-3 text-sm font-black transition whitespace-nowrap"
            >
              Launch Dashboard
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="https://vercel.com/new/import?s=https://github.com/ksraj20009/Agent"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-white/70 bg-white/10 hover:bg-white/20 px-5 py-3 text-sm font-bold text-white transition whitespace-nowrap"
            >
              Import on Vercel Free
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-orange-100 bg-white py-6 safe-x">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 font-mono text-center sm:text-left">
          <span>AgentWall · Runtime Firewall, MCP Connector &amp; Context Pilot</span>
          <span>100% ToS-Safe · Zero-Key Web Pilot · White &amp; Blaze Orange Edition</span>
        </div>
      </footer>
    </div>
  );
}
