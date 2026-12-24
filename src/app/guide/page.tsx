import Link from "next/link";
import {
  ShieldCheck,
  Download,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Sparkles,
  FileCode2,
  Cpu,
  ExternalLink,
  PlayCircle,
  Plug,
} from "lucide-react";
import { AgentGateLogo } from "@/components/logo";
import { LiveMiniSandbox } from "@/components/live-mini-sandbox";

export default function GuidePage() {
  return (
    <div className="min-h-dvh flex flex-col cyber-grid">
      <header className="sticky top-0 z-30 border-b border-orange-100 bg-white/90 backdrop-blur-xl safe-top">
        <div className="mx-auto max-w-5xl safe-x pb-3 flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2.5 shrink-0">
            <AgentGateLogo size={32} />
            <span className="font-black tracking-tight text-slate-950 text-lg">
              Agent<span className="text-[#FF5500]">Wall</span>
            </span>
          </Link>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-orange-300 hover:text-[#C2410C] whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Home
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center rounded-xl btn-orange px-3.5 py-1.5 text-xs font-bold whitespace-nowrap"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl safe-x py-8 space-y-8 safe-bottom">
        <section className="space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFBA8C] bg-[#FFF2E8] px-3 py-1 text-[11px] font-mono font-bold text-[#C2410C] uppercase">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#FF5500]" />
            Complete User Manual · 100% Free &amp; ToS-Safe
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-950">
            How AgentWall Works &amp; How to Connect Every AI
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
            Step-by-step guide to connecting{" "}
            <strong className="text-slate-900">Antigravity MCP, Claude Code, OpenCode, Cursor, ChatGPT, Claude, Gemini &amp; Perplexity</strong>{" "}
            safely on a strict $0 budget.
          </p>
        </section>

        {/* Official Demo Video */}
        <section className="glass-card-strong rounded-3xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-orange-100 bg-[#FFF8F2] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 min-w-0">
              <PlayCircle className="w-4 h-4 text-[#FF5500] shrink-0" />
              <span className="truncate">
                Official Demo: MCP Setup + Without vs. With AgentWall
              </span>
            </div>
            <a
              href="/agentwall-demo.webm"
              download
              className="inline-flex items-center gap-1 text-xs font-mono font-bold text-[#C2410C] hover:underline shrink-0 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download Video
            </a>
          </div>
          <div className="bg-[#141417]">
            <video
              controls
              playsInline
              preload="metadata"
              className="w-full max-h-[540px] block"
              src="/agentwall-demo.webm"
            >
              Your browser does not support embedded WebM video. Download it above.
            </video>
          </div>
        </section>

        {/* Live Zero-Signup Sandbox */}
        <LiveMiniSandbox />

        {/* MCP & CLI Quick Connect Table */}
        <section className="glass-card rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Plug className="w-5 h-5 text-[#FF5500]" />
            <h2 className="text-xl font-extrabold text-slate-950">
              Connect Any Agent or Editor (1 Minute)
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl border border-orange-200 bg-[#FFF8F2] p-4 space-y-1.5">
              <div className="font-extrabold text-slate-900">Antigravity / Cursor / Claude Desktop</div>
              <p className="text-slate-600">
                Open <strong>Dashboard → Connect</strong>, download <code className="font-mono text-[#C2410C]">mcp_config.json</code>, and paste into your MCP config. Tools exposed: <code className="font-mono">check_action</code>, <code className="font-mono">check_budget</code>, <code className="font-mono">redact_pii</code>, <code className="font-mono">verify_prompt</code>.
              </p>
            </div>
            <div className="rounded-2xl border border-orange-200 bg-[#FFF8F2] p-4 space-y-1.5">
              <div className="font-extrabold text-slate-900">Claude Code &amp; OpenCode</div>
              <p className="text-slate-600">
                Set <code className="font-mono text-[#C2410C]">ANTHROPIC_BASE_URL</code> + <code className="font-mono text-[#C2410C]">x-agentgate-id</code> for Claude Code, or download <code className="font-mono text-[#C2410C]">opencode.json</code> straight from the <strong>Connect</strong> tab.
              </p>
            </div>
          </div>
        </section>

        {/* Zero-Suspension Legal / ToS Safety Matrix */}
        <section className="glass-card rounded-3xl p-6 space-y-4">
          <h2 className="text-xl font-extrabold text-slate-950">100% Account-Safe &amp; Legal Guarantee</h2>
          <p className="text-sm text-slate-600">
            Your ChatGPT, Claude, Gemini, and Perplexity accounts stay completely protected because AgentWall{" "}
            <strong className="text-slate-900">never automates, scrapes, or spoofs user logins</strong>.
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-4 space-y-2">
              <h3 className="text-xs font-mono font-black uppercase text-emerald-800">What AgentWall DOES (100% Safe)</h3>
              <ul className="space-y-1.5 text-xs text-emerald-950">
                {[
                  "Saves your Context Vault privately in Supabase (RLS) or Chrome local storage",
                  "Rewrites rough prompts & scrubs emails/phones/API keys BEFORE you send",
                  "Inserts text into the chat box ONLY when YOU click Enhance",
                  "Scans code & .env files locally for secrets/bugs (zero API keys)",
                  "Proxies only official BYOK API keys in memory (never stored or logged)",
                ].map((txt) => (
                  <li key={txt} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{txt}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-4 space-y-2">
              <h3 className="text-xs font-mono font-black uppercase text-red-800">What AgentWall NEVER DOES (Zero Risk)</h3>
              <ul className="space-y-1.5 text-xs text-red-950">
                {[
                  "Never auto-clicks Send or presses Enter on ChatGPT, Claude, Gemini, or Perplexity",
                  "Never reads browser cookies, session tokens, passwords, or private chat history",
                  "Never runs headless bots, scrapers, or CAPTCHA bypasses",
                  "Never stores your OpenAI / Anthropic / Gemini API keys",
                  "Never resells accounts or violates provider Terms of Service",
                ].map((txt) => (
                  <li key={txt} className="flex items-start gap-2">
                    <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span>{txt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Step-by-step Guides */}
        <section className="grid md:grid-cols-3 gap-4">
          <div className="glass-card rounded-2xl p-5 space-y-3 min-w-0">
            <Sparkles className="w-6 h-6 text-[#FF5500]" />
            <h2 className="text-base font-extrabold text-slate-950">1. Zero-API-Key Web Users</h2>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600">
              <li>Open <strong>Dashboard → Context Pilot → Context Vault</strong> and save your role, stack &amp; constraints once.</li>
              <li>Pick one of 12 templates or dictate any messy prompt.</li>
              <li>Click <strong>Inject My Context &amp; Scrub PII</strong>, paste into ChatGPT / Claude / Gemini / Perplexity &amp; press Send.</li>
              <li>Paste the reply back to grow Memory &amp; draft the next prompt.</li>
            </ol>
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-3 min-w-0">
            <FileCode2 className="w-6 h-6 text-[#FF5500]" />
            <h2 className="text-base font-extrabold text-slate-950">2. CodeWall &amp; EnvGuard</h2>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600">
              <li>Open <strong>Dashboard → Code Review</strong>.</li>
              <li>Paste any file, <code className="font-mono text-slate-900">git diff</code>, or <code className="font-mono text-slate-900">.env</code> file.</li>
              <li>Catches leaked keys, SQLi, XSS, SSRF, missing RLS &amp; <code className="font-mono text-slate-900">NEXT_PUBLIC_</code> secrets locally.</li>
              <li>Copy the <strong>AI Fix Prompt</strong> or clean <code className="font-mono text-slate-900">.env.example</code>.</li>
            </ol>
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-3 min-w-0">
            <Cpu className="w-6 h-6 text-[#FF5500]" />
            <h2 className="text-base font-extrabold text-slate-950">3. Compare &amp; Kill Switch</h2>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600">
              <li>Open <strong>Dashboard → Compare</strong> to test Without vs. With live.</li>
              <li>Every API call enforces Kill Switch (<code className="font-mono text-red-600">403</code>), loop limits (<code className="font-mono text-[#FF5500]">429</code>) &amp; hourly/daily USD caps.</li>
              <li>Flip the red <strong>Master Kill</strong> switch anytime from your phone.</li>
            </ol>
          </div>
        </section>

        {/* Download Chrome Extension + Deploy Free on Vercel */}
        <section className="grid md:grid-cols-2 gap-4">
          <div className="glass-card-orange rounded-2xl p-6 space-y-3 min-w-0">
            <h2 className="text-lg font-extrabold text-slate-950">Install Safe Chrome Extension (MV3)</h2>
            <ol className="list-decimal list-inside space-y-1 text-xs text-slate-700">
              <li>Download &amp; unzip <code className="font-mono text-[#C2410C] break-all">agentwall-chrome-extension.zip</code>.</li>
              <li>Open <code className="font-mono text-slate-900">chrome://extensions</code> &amp; enable <strong>Developer mode</strong>.</li>
              <li>Click <strong>Load unpacked</strong> and choose the unzipped folder.</li>
              <li>Open ChatGPT, Claude, Gemini, or Perplexity and tap the orange <strong>AgentWall</strong> pill!</li>
            </ol>
            <a
              href="/agentwall-chrome-extension.zip"
              download
              className="inline-flex items-center gap-2 rounded-xl btn-orange px-4 py-2.5 text-sm font-bold"
            >
              <Download className="w-4 h-4 shrink-0" />
              Download Chrome Extension (.zip)
            </a>
          </div>

          <div className="glass-card-strong rounded-2xl p-6 space-y-3 min-w-0">
            <h2 className="text-lg font-extrabold text-slate-950">Deploy Forever at $0 on Vercel Free</h2>
            <p className="text-xs text-slate-600">
              Import your GitHub repo on Vercel Hobby Free and add two public env vars:{" "}
              <code className="font-mono text-slate-900 break-all">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code className="font-mono text-slate-900 break-all">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
            </p>
            <a
              href="https://vercel.com/new/import?s=https://github.com/ksraj20009/Agent"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 hover:bg-slate-800 px-4 py-2.5 text-sm font-bold text-white transition"
            >
              Import on Vercel Free
              <ExternalLink className="w-4 h-4 shrink-0" />
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
