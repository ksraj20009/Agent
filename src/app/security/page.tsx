import { Suspense } from "react";
import { ShieldCheck, Lock, Database, KeyRound, EyeOff, Server, CheckCircle2, XCircle } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { SecurityGuardrailsClient } from "@/components/security-guardrails-client";

export const metadata = {
  title: "Inline Guardrails & Security Center — AgentWall",
  description: "Live per-agent PII redactor, secret leak blocker, injection shield, custom regex rule builder, 16-table Supabase RLS, and zero-key-storage proof.",
};

export default function SecurityPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink cyber-grid">
      <SiteHeader active="/security" />
      <main className="flex-1 mx-auto w-full max-w-5xl safe-x py-10 space-y-8 safe-bottom">
        <section className="space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-mint/40 bg-mint/12 px-3 py-1 text-[11px] font-mono font-bold text-mint uppercase">
            <ShieldCheck className="w-3.5 h-3.5" />
            Inline Guardrails &amp; Trust Center
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-ink">
            Zero Stored API Keys. 16-Table RLS. Live Inline Shields.
          </h1>
          <p className="text-sm sm:text-base text-ink-muted max-w-2xl">
            Toggle runtime shields per agent, author custom regex rules, and inspect our exact security guarantees.
          </p>
        </section>

        <Suspense fallback={<div className="glass-card rounded-2xl p-6 text-xs font-mono text-ink-muted">Loading guardrails…</div>}>
          <SecurityGuardrailsClient />
        </Suspense>

        <section className="grid sm:grid-cols-2 gap-4">
          {[
            {
              icon: KeyRound,
              title: "Memory-Only BYOK Proxying",
              desc: "Your Authorization / x-api-key / x-goog-api-key header passes strictly through RAM and is redacted before any log or webhook.",
            },
            {
              icon: Database,
              title: "16-Table Postgres RLS Isolation",
              desc: "Every table enforces Row Level Security with (SELECT auth.uid()) = user_id policies and zero anon table access.",
            },
            {
              icon: EyeOff,
              title: "Pre-Storage PII & Secret Redaction",
              desc: "Masks emails, phones, cards, SSNs, Aadhaar, PAN, and blocks sk-, ghp_, AIza, AWS, Stripe, and Supabase keys.",
            },
            {
              icon: Server,
              title: "SSRF & Base64 Injection Shielding",
              desc: "Blocks private RFC1918 / metadata custom URLs and decodes hidden Base64 payloads before checking 14+ injection rules.",
            },
          ].map((p) => (
            <div key={p.title} className="glass-card rounded-2xl p-5 space-y-2">
              <div className="h-10 w-10 rounded-xl bg-brand/12 border border-brand/35 flex items-center justify-center">
                <p.icon className="w-5 h-5 text-brand" />
              </div>
              <h2 className="text-base font-extrabold text-ink">{p.title}</h2>
              <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </section>

        <section className="glass-card-strong rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-brand" />
            <h2 className="text-lg font-extrabold text-ink">Branded Firewall Response Headers</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-line font-mono text-[11px] uppercase text-ink-subtle">
                  <th className="py-2 pr-4">Header</th>
                  <th className="py-2 pr-4">Example Value</th>
                  <th className="py-2">Meaning</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-ink-muted">
                {[
                  ["X-Protected-By", "AgentWall-Firewall", "Confirms request traversed the runtime firewall."],
                  ["X-AgentGate-Status", "ALLOWED | BLOCKED | CACHED", "Real-time enforcement decision."],
                  ["X-AgentGate-Saved-USD", "0.024000", "Cumulative USD saved from blocks and cache hits."],
                  ["X-AgentGate-Cache", "HIT | MISS | BYPASS", "SHA-256 deterministic response cache state."],
                  ["X-AgentGate-Fallback", "true", "Present when primary provider failed and backup routed."],
                  ["X-AgentGate-Spend-USD", "0.002100", "Tracked cumulative daily USD spend for the agent."],
                ].map(([h, v, m]) => (
                  <tr key={h}>
                    <td className="py-2.5 pr-4 font-mono font-bold text-brand whitespace-nowrap">{h}</td>
                    <td className="py-2.5 pr-4 font-mono text-ink whitespace-nowrap">{v}</td>
                    <td className="py-2.5">{m}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-mint/40 bg-mint/12 p-5 space-y-2 text-xs text-ink-muted">
            <h3 className="font-mono font-black uppercase text-mint">Verified Safe Practices</h3>
            {[
              "Minimal Chrome MV3 permissions: storage & clipboardWrite only",
              "HMAC-SHA256 signed outbound webhook alerts (Slack/Discord/Telegram)",
              "Strict HSTS, X-Frame-Options: DENY, nosniff headers",
              "Zero-Log Privacy Mode option per agent",
            ].map((x) => (
              <div key={x} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-mint shrink-0 mt-0.5" />
                <span>{x}</span>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-crimson/40 bg-crimson/12 p-5 space-y-2 text-xs text-ink-muted">
            <h3 className="font-mono font-black uppercase text-crimson">Explicitly Prohibited</h3>
            {[
              "Auto-submitting or scraping ChatGPT / Claude / Gemini / Perplexity",
              "Reading browser cookies, session tokens, or private chat history",
              "Persisting plaintext LLM API keys or raw .env secrets in Postgres",
              "Bypassing provider rate limits or CAPTCHAs",
            ].map((x) => (
              <div key={x} className="flex items-start gap-2">
                <XCircle className="w-4 h-4 text-crimson shrink-0 mt-0.5" />
                <span>{x}</span>
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
