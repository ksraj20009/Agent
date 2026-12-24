import { ShieldCheck, Lock, Database, KeyRound, EyeOff, Server, CheckCircle2, XCircle } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";

export const metadata = {
  title: "Security & Trust Center — AgentWall",
  description: "Architecture, zero-key-storage BYOK guarantee, 14-table Supabase RLS, ToS-safe rules & response header specification.",
};

export default function SecurityPage() {
  return (
    <div className="min-h-dvh flex flex-col cyber-grid">
      <SiteHeader active="/security" />
      <main className="flex-1 mx-auto w-full max-w-5xl safe-x py-10 space-y-8 safe-bottom">
        <section className="space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-mono font-bold text-emerald-700 uppercase">
            <ShieldCheck className="w-3.5 h-3.5" />
            Trust &amp; Security Architecture
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-950">
            Zero Stored API Keys. Strict Tenant Isolation. 100% ToS-Safe.
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
            Every design choice in AgentWall prioritizes user safety, legal compliance, and zero secret exposure.
          </p>
        </section>

        {/* 4 Security Pillars */}
        <section className="grid sm:grid-cols-2 gap-4">
          {[
            {
              icon: KeyRound,
              title: "Memory-Only BYOK Proxying",
              desc: "Your Authorization / x-api-key / x-goog-api-key header is forwarded directly to the upstream provider in RAM and stripped & redacted before any log or webhook is generated.",
            },
            {
              icon: Database,
              title: "14-Table Postgres RLS Isolation",
              desc: "Every table enforces Row Level Security with (SELECT auth.uid()) = user_id policies and zero anon table privileges. User B can never read User A's agents, logs, prompts, or reviews.",
            },
            {
              icon: EyeOff,
              title: "Pre-Storage PII & Secret Redaction",
              desc: "CodeWall, EnvGuard, Context Pilot, and the runtime proxy scrub sk-, AIza, ghp_, emails, SSNs, cards, and phone numbers before database writes.",
            },
            {
              icon: Server,
              title: "SSRF & Prompt Injection Shielding",
              desc: "Blocks localhost / private RFC1918 / cloud metadata (169.254.169.254) custom URLs in production and intercepts jailbreak & env-dump attempts before upstream calls.",
            },
          ].map((p) => (
            <div key={p.title} className="glass-card rounded-2xl p-5 space-y-2">
              <div className="h-10 w-10 rounded-xl bg-[#FFF2E8] border border-[#FFBA8C] flex items-center justify-center">
                <p.icon className="w-5 h-5 text-[#FF5500]" />
              </div>
              <h2 className="text-base font-extrabold text-slate-950">{p.title}</h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{p.desc}</p>
            </div>
          ))}
        </section>

        {/* Response Header Spec */}
        <section className="glass-card-strong rounded-3xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-[#FF5500]" />
            <h2 className="text-lg font-extrabold text-slate-950">Branded Firewall Response Headers</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="border-b border-orange-200 font-mono text-[11px] uppercase text-slate-500">
                  <th className="py-2 pr-4">Header</th>
                  <th className="py-2 pr-4">Example Value</th>
                  <th className="py-2">Meaning</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-orange-100 text-slate-700">
                {[
                  ["X-Protected-By", "AgentGate-Firewall", "Confirms request traversed the runtime firewall."],
                  ["X-AgentWall-Shield", "ACTIVE | BLOCKED", "AgentWall shield decision for the request."],
                  ["X-AgentWall-Safe-Mode", "HUMAN-IN-LOOP-BYOK", "Verifies no autonomous account automation."],
                  ["X-AgentGate-Spend-USD", "0.002100", "Tracked cumulative daily USD spend for the agent."],
                  ["X-RateLimit-Remaining", "29", "Requests remaining in the current 1-minute window."],
                ].map(([h, v, m]) => (
                  <tr key={h}>
                    <td className="py-2.5 pr-4 font-mono font-bold text-[#C2410C] whitespace-nowrap">{h}</td>
                    <td className="py-2.5 pr-4 font-mono text-slate-900 whitespace-nowrap">{v}</td>
                    <td className="py-2.5">{m}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Account-Safe Matrix */}
        <section className="grid sm:grid-cols-2 gap-4">
          <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-5 space-y-2 text-xs text-emerald-950">
            <h3 className="font-mono font-black uppercase text-emerald-800">Verified Safe Practices</h3>
            {[
              "Minimal Chrome MV3 permissions: storage & clipboardWrite only",
              "HMAC-SHA256 signed outbound webhook alerts",
              "Strict HSTS, X-Frame-Options: DENY, nosniff security headers",
              "1-click permanent account & data deletion cascades cleanly",
            ].map((x) => (
              <div key={x} className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{x}</span>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border-2 border-red-200 bg-red-50 p-5 space-y-2 text-xs text-red-950">
            <h3 className="font-mono font-black uppercase text-red-800">Explicitly Prohibited</h3>
            {[
              "Auto-submitting or automating ChatGPT / Claude / Gemini / Perplexity",
              "Reading browser cookies, session tokens, or private chat history",
              "Persisting plaintext LLM API keys or raw .env secrets in Postgres",
              "Sharing accounts or bypassing provider rate limits / CAPTCHAs",
            ].map((x) => (
              <div key={x} className="flex items-start gap-2">
                <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{x}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-extrabold text-slate-950">Self-Hosted Shield Badge</h3>
            <p className="text-xs text-slate-600">Embed directly from your own deployment at <code>/api/badge</code>.</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/api/badge?label=AgentWall&status=PROTECTED" alt="AgentWall Protected Badge" width={170} height={24} />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
