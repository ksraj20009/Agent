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
} from "lucide-react";
import { AgentGateLogo } from "@/components/logo";

export default function GuidePage() {
  return (
    <div className="min-h-dvh flex flex-col cyber-grid">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0A0F2C]/85 backdrop-blur-xl safe-top">
        <div className="mx-auto max-w-5xl safe-x pb-3 flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <AgentGateLogo size={32} />
            <span className="font-bold tracking-tight text-white text-lg">
              Agent<span className="text-mint">Wall</span>
            </span>
          </Link>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-ink hover:text-white whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Home
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center rounded-xl bg-violet hover:bg-violet-hover px-3.5 py-1.5 text-xs font-semibold text-white whitespace-nowrap"
            >
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl safe-x py-8 space-y-8 safe-bottom">
        <section className="space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-mint/40 bg-mint/10 px-3 py-1 text-[11px] font-mono text-mint uppercase">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            Complete User Manual · 100% Free &amp; ToS-Safe
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white">
            How AgentWall Works (Zero Bans · Zero API Keys Needed)
          </h1>
          <p className="text-sm sm:text-base text-ink-muted max-w-2xl">
            AgentWall combines two 100% free tools under one shield: a{" "}
            <strong className="text-white">Zero-API-Key Context Vault, Prompt Pilot &amp; Code Reviewer</strong>{" "}
            for ChatGPT, Claude, Gemini &amp; Perplexity web users, plus a{" "}
            <strong className="text-white">Universal BYOK Runtime Firewall &amp; Kill Switch</strong>{" "}
            for developers and Antigravity MCP agents.
          </p>
        </section>

        {/* Demo Video */}
        <section className="glass-card-strong rounded-3xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-white min-w-0">
              <PlayCircle className="w-4 h-4 text-mint shrink-0" />
              <span className="truncate">Official Demo — ChatGPT · Claude · Gemini · Perplexity · CodeWall</span>
            </div>
            <a
              href="/agentwall-demo.webm"
              download
              className="inline-flex items-center gap-1 text-xs font-mono text-mint hover:underline shrink-0 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Download Video
            </a>
          </div>
          <div className="bg-[#050819]">
            <video
              controls
              playsInline
              preload="metadata"
              className="w-full max-h-[520px] block"
              src="/agentwall-demo.webm"
            >
              Your browser does not support embedded WebM video. Download it above.
            </video>
          </div>
        </section>

        {/* Zero-Suspension Legal / ToS Safety Matrix */}
        <section className="glass-card rounded-3xl p-6 space-y-4">
          <h2 className="text-xl font-bold text-white">100% Account-Safe &amp; Legal Guarantee</h2>
          <p className="text-sm text-ink-muted">
            Your ChatGPT, Claude, Gemini, and Perplexity accounts are completely protected because AgentWall{" "}
            <strong className="text-white">never automates, scrapes, or spoofs user logins</strong>.
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-mint/35 bg-mint/[0.06] p-4 space-y-2">
              <h3 className="text-xs font-mono font-bold uppercase text-mint">What AgentWall DOES (100% Safe)</h3>
              <ul className="space-y-1.5 text-xs text-[#d1fae5]">
                {[
                  "Saves your Context Vault in your private Supabase account (RLS) or Chrome local storage",
                  "Rewrites rough prompts & scrubs emails/phones/API keys BEFORE you send them",
                  "Inserts text into the chat box ONLY when YOU click Enhance",
                  "Checks your own code locally for security bugs (CodeRabbit-style)",
                  "Proxies only official BYOK API keys in memory (never stored or logged)",
                ].map((txt) => (
                  <li key={txt} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-mint shrink-0 mt-0.5" />
                    <span>{txt}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-crimson/35 bg-crimson/[0.06] p-4 space-y-2">
              <h3 className="text-xs font-mono font-bold uppercase text-crimson">What AgentWall NEVER DOES (Zero Risk)</h3>
              <ul className="space-y-1.5 text-xs text-[#ffd4dc]">
                {[
                  "Never auto-clicks Send or presses Enter on ChatGPT, Claude, Gemini, or Perplexity",
                  "Never reads browser cookies, session tokens, passwords, or private chat history",
                  "Never runs headless bots, scrapers, or CAPTCHA bypasses",
                  "Never stores your OpenAI / Anthropic / Gemini API keys",
                  "Never resells or shares accounts or violates provider Terms of Service",
                ].map((txt) => (
                  <li key={txt} className="flex items-start gap-2">
                    <XCircle className="w-4 h-4 text-crimson shrink-0 mt-0.5" />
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
            <Sparkles className="w-6 h-6 text-mint" />
            <h2 className="text-base font-bold text-white">1. Zero-API-Key Web Users</h2>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-ink-muted">
              <li>Open <strong>Dashboard → Context Pilot → Context Vault</strong> and save your role, tech stack, style, and constraints once.</li>
              <li>Speak or type any messy prompt (code, image, video, research).</li>
              <li>Click <strong>Inject My Context &amp; Scrub PII</strong>, copy, open ChatGPT / Claude / Gemini / Perplexity, paste &amp; press Send.</li>
              <li>Paste the AI reply back to auto-grow Memory &amp; draft your next prompt!</li>
            </ol>
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-3 min-w-0">
            <FileCode2 className="w-6 h-6 text-[#c4b5fd]" />
            <h2 className="text-base font-bold text-white">2. CodeWall Code Reviewer</h2>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-ink-muted">
              <li>Open <strong>Dashboard → Code Review</strong>.</li>
              <li>Paste any file, snippet, or <code className="font-mono text-white">git diff</code> (or click Upload File).</li>
              <li>AgentWall scans 15+ security/quality rules (hardcoded keys, SQLi, XSS, SSRF, missing RLS) and grades it A–F.</li>
              <li>Click <strong>Copy AI Fix Prompt</strong> to paste straight into Antigravity, Claude, or ChatGPT.</li>
            </ol>
          </div>

          <div className="glass-card rounded-2xl p-5 space-y-3 min-w-0">
            <Cpu className="w-6 h-6 text-amber" />
            <h2 className="text-base font-bold text-white">3. Antigravity &amp; API Firewall</h2>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-ink-muted">
              <li>Create an agent inside <strong>Agents → New Agent</strong> and pick any of 14 LLMs.</li>
              <li>Click <strong>Connect</strong> to copy the <code className="font-mono text-white">mcp_config.json</code> (Antigravity / Cursor / Claude Desktop) or SDK snippet.</li>
              <li>Every call gets Kill-Switch (<code className="font-mono text-crimson">403</code>), RPM loop protection (<code className="font-mono text-[#c4b5fd]">429</code>), hourly/daily USD caps, and Prompt Injection shielding.</li>
            </ol>
          </div>
        </section>

        {/* Download Chrome Extension + Deploy Free on Vercel */}
        <section className="grid md:grid-cols-2 gap-4">
          <div className="glass-card-strong rounded-2xl p-6 space-y-3 min-w-0">
            <h2 className="text-lg font-bold text-white">Install Safe Chrome Extension (MV3)</h2>
            <ol className="list-decimal list-inside space-y-1 text-xs text-ink-muted">
              <li>Download &amp; unzip <code className="font-mono text-white break-all">agentwall-chrome-extension.zip</code> below.</li>
              <li>Open <code className="font-mono text-white">chrome://extensions</code> and enable <strong>Developer mode</strong>.</li>
              <li>Click <strong>Load unpacked</strong> and select the unzipped folder.</li>
              <li>Open ChatGPT, Claude, Gemini, or Perplexity and tap the floating <strong>AgentWall</strong> pill!</li>
            </ol>
            <a
              href="/agentwall-chrome-extension.zip"
              download
              className="inline-flex items-center gap-2 rounded-xl bg-mint text-[#0A0F2C] hover:bg-[#33ffc2] px-4 py-2.5 text-sm font-bold transition"
            >
              <Download className="w-4 h-4 shrink-0" />
              Download Chrome Extension (.zip)
            </a>
          </div>

          <div className="glass-card-strong rounded-2xl p-6 space-y-3 min-w-0">
            <h2 className="text-lg font-bold text-white">Deploy Forever at $0 on Vercel Free</h2>
            <p className="text-xs text-ink-muted">
              Click below to deploy your GitHub repo on Vercel Hobby Free with two public env vars:{" "}
              <code className="font-mono text-white break-all">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
              <code className="font-mono text-white break-all">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>.
            </p>
            <a
              href="https://vercel.com/new/import?s=https://github.com/ksraj20009/Agent"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-violet hover:bg-violet-hover px-4 py-2.5 text-sm font-bold text-white transition"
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
