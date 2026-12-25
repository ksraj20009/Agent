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
  Check,
  Wrench,
  BookOpen,
  HeartHandshake,
  Play,
} from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { HomePlayground } from "@/components/home-playground";
import { SavingsCalculator } from "@/components/savings-calculator";

export default function HomePage() {
  const features = [
    {
      icon: OctagonAlert,
      title: "Instant Kill Switch",
      desc: "Freeze one agent or your entire fleet in a single tap. Returns HTTP 403 before any token is billed.",
      meta: "HTTP 403",
    },
    {
      icon: Repeat,
      title: "Loop & Budget Caps",
      desc: "Enforce per-minute RPM, hourly velocity, and hard daily USD caps with auto-downgrade at 80%.",
      meta: "HTTP 429",
    },
    {
      icon: KeyRound,
      title: "Secret Leak Blocker",
      desc: "Catches OpenAI, Anthropic, GitHub, AWS, Google, Stripe, Slack, and Supabase keys before exit.",
      meta: "Zero leaks",
    },
    {
      icon: EyeOff,
      title: "In-Flight PII Redaction",
      desc: "Masks emails, phones, cards, SSNs, Aadhaar, and PAN before prompts reach external models.",
      meta: "Redacted",
    },
    {
      icon: DatabaseZap,
      title: "Exact Response Cache",
      desc: "Serves repeated deterministic prompts from SHA-256 cache at $0 token cost with savings tracking.",
      meta: "$0 hits",
    },
    {
      icon: GitBranch,
      title: "Auto-Fallback Routing",
      desc: "Fails over automatically to Groq, OpenRouter, DeepSeek, or a backup endpoint on 429 or 5xx.",
      meta: "Failover",
    },
  ];

  const routeLinks = [
    { href: "/dashboard", label: "Console", desc: "KPIs, kill switch & agents", icon: ShieldCheck },
    { href: "/tools", label: "Security Tools", desc: "9 free browser utilities", icon: Wrench },
    { href: "/docs", label: "Integration Docs", desc: "10+ SDKs & MCP configs", icon: BookOpen },
    { href: "/free", label: "Free Architecture", desc: "Why it stays $0 forever", icon: HeartHandshake },
  ];

  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      <SiteHeader active="/" />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-line">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 hero-grid" />
          <div className="relative mx-auto max-w-6xl safe-x pt-14 sm:pt-20 pb-14 sm:pb-16 space-y-10">
            <div className="text-center max-w-3xl mx-auto space-y-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink-muted">
                <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
                Free forever · Zero API keys stored
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[56px] font-semibold tracking-tight leading-[1.08] text-ink">
                A runtime firewall &amp; kill switch for{" "}
                <span className="brand-grad-text">AI agents</span>
              </h1>

              <p className="text-[15px] sm:text-lg text-ink-muted max-w-xl mx-auto leading-relaxed">
                Drop one line between your agents and OpenAI, Anthropic, Gemini, Groq, or MCP to stop runaway bills, secret leaks, and prompt injections.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Link
                  href="/login?mode=signup"
                  className="inline-flex items-center gap-2 rounded-lg btn-orange px-5 py-2.5 text-sm font-medium"
                >
                  Start free
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/tools"
                  className="inline-flex items-center gap-2 rounded-lg border border-line bg-surface hover:bg-subtle px-5 py-2.5 text-sm font-medium text-ink transition"
                >
                  <Wrench className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                  Explore free tools
                </Link>
              </div>
            </div>

            <HomePlayground />
          </div>
        </section>

        {/* One-line integration comparison */}
        <section className="mx-auto max-w-6xl safe-x py-16 sm:py-20 space-y-8">
          <div className="max-w-xl space-y-2">
            <p className="text-xs font-mono font-medium uppercase tracking-wider text-brand">
              Drop-in proxy
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
              Protect any SDK in one line
            </h2>
            <p className="text-sm text-ink-muted leading-relaxed">
              Point your existing OpenAI-compatible client at KillLatch. Your provider key passes straight through memory and is never persisted.
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-surface overflow-hidden grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-line">
            <div className="p-5 sm:p-6 space-y-3 min-w-0">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-ink-muted">Before · Unprotected</span>
                <span className="font-mono text-[11px] text-crimson">No cap or kill switch</span>
              </div>
              <pre className="terminal-box rounded-xl p-4 text-xs leading-relaxed font-mono text-zinc-300 overflow-x-auto">
{`const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  // No budget cap or loop guard
  // No PII redaction or secret check
});`}
              </pre>
            </div>

            <div className="p-5 sm:p-6 space-y-3 min-w-0">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-ink">After · With KillLatch</span>
                <span className="font-mono text-[11px] text-mint">403 · 429 · Cache</span>
              </div>
              <pre className="terminal-box rounded-xl p-4 text-xs leading-relaxed font-mono text-emerald-300/95 overflow-x-auto">
{`const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: "https://your-domain/api/v1",
  defaultHeaders: { "x-agentgate-id": "ag_live_..." },
});`}
              </pre>
            </div>
          </div>
        </section>

        {/* Feature Grid */}
        <section className="mx-auto max-w-6xl safe-x pb-16 sm:pb-20 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-mono font-medium uppercase tracking-wider text-brand">
                Defense stack
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
                Built for calm control in production
              </h2>
            </div>
            <Link
              href="/docs"
              className="text-sm font-medium text-ink-muted hover:text-ink inline-flex items-center gap-1 transition"
            >
              Read docs <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {features.map((f) => (
              <div
                key={f.title}
                className="group rounded-xl border border-line bg-surface p-5 space-y-3 hover:border-[var(--ag-border-hover)] transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="h-9 w-9 rounded-lg border border-line bg-subtle flex items-center justify-center text-ink-muted group-hover:text-brand transition">
                    <f.icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <span className="text-[11px] font-mono text-ink-subtle">{f.meta}</span>
                </div>
                <div className="space-y-1">
                  <h3 className="text-[15px] font-semibold text-ink">{f.title}</h3>
                  <p className="text-[13px] text-ink-muted leading-relaxed">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Architecture Principle + Quick Routes */}
        <section className="mx-auto max-w-6xl safe-x pb-16 sm:pb-20">
          <div className="rounded-2xl border border-line bg-elevated p-6 sm:p-10 grid lg:grid-cols-5 gap-8 items-center">
            <div className="lg:col-span-3 space-y-4">
              <p className="text-xs font-mono font-medium uppercase tracking-wider text-brand">
                Free forever
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-ink">
                No $50k/yr contracts for basic agent safety
              </h2>
              <p className="text-sm text-ink-muted leading-relaxed max-w-lg">
                KillLatch runs on lightweight edge rules and pass-through BYOK routing. Your keys stay in memory only—never stored, logged, or resold.
              </p>
              <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-[13px] text-ink-muted">
                {["Zero LLM markup", "Zero key storage", "Tenant-isolated RLS", "ToS-safe"].map((item) => (
                  <li key={item} className="inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5 text-mint" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-2 grid grid-cols-2 gap-3">
              {routeLinks.map((r) => (
                <Link
                  key={r.href}
                  href={r.href}
                  className="rounded-xl border border-line bg-surface hover:border-brand/50 p-4 transition space-y-1.5"
                >
                  <r.icon className="w-4 h-4 text-brand" aria-hidden="true" />
                  <div className="text-[13px] font-semibold text-ink">{r.label}</div>
                  <div className="text-xs text-ink-subtle leading-snug">{r.desc}</div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Savings Estimator + Demo Video */}
        <section className="mx-auto max-w-6xl safe-x pb-12 grid lg:grid-cols-2 gap-6 items-start">
          <SavingsCalculator />

          <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-ink">
                <Play className="w-3.5 h-3.5 text-brand" aria-hidden="true" />
                <span>49-second walkthrough</span>
              </div>
              <a
                href="/killlatch-chrome-extension.zip"
                download
                className="text-xs font-medium text-ink-muted hover:text-brand transition"
              >
                Download Chrome Extension
              </a>
            </div>
            <video
              controls
              preload="metadata"
              playsInline
              className="w-full rounded-xl border border-line bg-black aspect-video"
            >
              <source src="/killlatch-demo.webm" type="video/webm" />
            </video>
            <p className="text-[13px] text-ink-muted leading-relaxed">
              See KillLatch connect to Antigravity MCP, Claude Code, OpenCode, and everyday browser workflows with zero stored keys.
            </p>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
