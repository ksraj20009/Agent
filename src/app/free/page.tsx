import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Lock, Server, ShieldCheck, ArrowRight, HeartHandshake } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "Free Forever ($0 Catch) & Architecture — AgentGate",
  description: "How AgentGate stays 100% free forever via BYOK pass-through proxying, zero API key storage, Vercel Free, and Supabase Free.",
};

export default function FreePage() {
  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      <SiteHeader active="/free" />
      <main className="flex-1 mx-auto max-w-5xl w-full safe-x py-10 space-y-8">
        <div className="space-y-3 max-w-3xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-mint/40 bg-mint/12 px-3 py-0.5 text-[10px] font-mono font-bold uppercase text-mint">
            <HeartHandshake className="w-3 h-3" /> Free Forever Manifesto
          </span>
          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-ink">
            $0 Catch. <span className="text-brand">BYOK Pass-Through.</span>
          </h1>
          <p className="text-base text-ink-muted leading-relaxed">
            Enterprise AI firewall vendors charge thousands per month because they run heavy GPU clusters. AgentGate uses deterministic, zero-latency rule engines, SHA-256 response caching, and strict tenant isolation — keeping the platform fast and free forever.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          {[
            { icon: Server, title: "Lightweight Edge Proxy ($0)", desc: "Low-overhead routing handles streaming SSE pass-through, fallback failover, and public trust pages at near-zero cost." },
            { icon: ShieldCheck, title: "Isolated Tenant Vault ($0)", desc: "Every user workspace is strictly isolated with access policies for agent configs, budget counters, cache entries, and logs." },
            { icon: Lock, title: "Zero Keys Stored", desc: "Your Authorization header passes straight through in RAM to your LLM provider. Never logged, never persisted." },
          ].map((c) => (
            <div key={c.title} className="glass-card rounded-2xl p-5 space-y-2.5">
              <c.icon className="w-5 h-5 text-brand" />
              <h2 className="text-base font-bold text-ink">{c.title}</h2>
              <p className="text-xs text-ink-muted leading-relaxed">{c.desc}</p>
            </div>
          ))}
        </div>

        <section className="glass-card-orange rounded-3xl p-6 space-y-3 min-w-0">
          <h2 className="text-lg font-black text-ink">Zero-Key-Storage Architecture Proof</h2>
          <pre className="terminal-box rounded-2xl p-4 text-xs font-mono text-emerald-300 overflow-x-auto max-w-full">
{`// src/lib/universal-proxy.ts — Pass-through only, never saved to Postgres
const upstreamAuth = params.extractAuth(request);
// Forwarded strictly in-memory for this single HTTP request:
upstreamRes = await fetch(targetUrl, {
  method: "POST",
  headers: { "Content-Type": "application/json", ...upstreamAuth.headers },
  body: outboundBody, // PII-scrubbed, secret-checked, injection-checked
});
// Request logs ALWAYS run through redactSecrets() before insert.`}
          </pre>
          <ul className="grid sm:grid-cols-2 gap-2 pt-2 text-xs text-ink-muted">
            {["No credit card required", "No LLM token markup", "Full Row-Level Security (RLS)", "100% ToS-safe (never automates consumer web chats)"].map((i) => (
              <li key={i} className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-mint shrink-0" /> {i}</li>
            ))}
          </ul>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link href="/login?mode=signup" className="inline-flex items-center gap-2 rounded-2xl btn-orange px-6 py-3 text-sm font-bold">
            Create Free Account <ArrowRight className="w-4 h-4" />
          </Link>
          <Link href="/tools" className="inline-flex items-center gap-2 rounded-2xl border border-line bg-surface px-6 py-3 text-sm font-bold text-ink">
            Use Free Tools Without Login
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
