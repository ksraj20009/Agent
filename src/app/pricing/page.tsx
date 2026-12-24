import Link from "next/link";
import { CheckCircle2, ArrowRight, ShieldCheck } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { SavingsCalculator } from "@/components/savings-calculator";

export const metadata = {
  title: "Pricing — AgentWall ($0 / ₹0 Free Forever Stack)",
  description: "Transparent $0 forever BYOK and free-tier architecture for solo founders, developers, and teams.",
};

export default function PricingPage() {
  return (
    <div className="min-h-dvh flex flex-col cyber-grid">
      <SiteHeader active="/pricing" />
      <main className="flex-1 mx-auto w-full max-w-6xl safe-x py-10 space-y-10 safe-bottom">
        <section className="text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFBA8C] bg-[#FFF2E8] px-3 py-1 text-[11px] font-mono font-bold text-[#C2410C] uppercase">
            <ShieldCheck className="w-3.5 h-3.5 text-[#FF5500]" />
            Zero Markup · Zero API Resale
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-slate-950">
            Free Forever for <span className="brand-grad-text">Solo Founders</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Because AgentWall runs on Vercel Free + Supabase Free + pass-through BYOK, you pay <strong>$0 / ₹0</strong> to us forever.
          </p>
        </section>

        <section className="grid md:grid-cols-3 gap-5">
          {[
            {
              name: "Web Shield & Extension",
              price: "$0",
              sub: "₹0 / month · No API key required",
              badge: "Best for Students & Founders",
              highlight: false,
              items: [
                "Chrome Extension MV3 (ChatGPT, Claude, Gemini, Perplexity)",
                "Persistent Context Vault (Supabase RLS or Local)",
                "12 One-Tap Prompt Studio Templates",
                "Local PII & Secret Scrubber before Send",
                "Reply-to-Memory Loop & Goal Queues",
                "CodeWall + EnvGuard (.env Leak Scan)",
              ],
              cta: "Start Free",
              href: "/login?mode=signup",
            },
            {
              name: "Developer Firewall (BYOK)",
              price: "$0",
              sub: "₹0 / month · Unlimited agents on your Supabase Free DB",
              badge: "Most Popular",
              highlight: true,
              items: [
                "Everything in Web Shield",
                "Antigravity MCP, Claude Code & OpenCode Connectors",
                "14 LLM Providers + Native Claude/Gemini/Responses APIs",
                "Master Kill Switch (403) & Atomic RPM Loop Guard (429)",
                "Hourly & Daily USD Budget Caps + Token Clamping",
                "Slack / Discord / HMAC-SHA256 Alert Webhooks",
              ],
              cta: "Open Control Plane",
              href: "/login?mode=signup",
            },
            {
              name: "Self-Hosted Clone",
              price: "$0",
              sub: "Deploy on your own Vercel Free + Supabase Free",
              badge: "100% Ownership",
              highlight: false,
              items: [
                "Full source code on GitHub (ksraj20009/Agent)",
                "Your own isolated Postgres database & RLS",
                "Custom domain & self-hosted SVG shield badge",
                "Zero vendor lock-in & Policy JSON backup/restore",
                "Optional upgrade to Vercel Pro / Supabase Pro anytime",
              ],
              cta: "Deploy on Vercel Free",
              href: "https://vercel.com/new/import?s=https://github.com/ksraj20009/Agent",
            },
          ].map((plan) => (
            <div
              key={plan.name}
              className={`rounded-3xl p-6 flex flex-col justify-between gap-5 ${
                plan.highlight ? "glass-card-orange ring-2 ring-[#FF5500]" : "glass-card"
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase px-2.5 py-1 rounded-full bg-white border border-orange-200 text-[#C2410C]">
                    {plan.badge}
                  </span>
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-950">{plan.name}</h2>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span className="text-4xl font-black font-mono text-slate-950">{plan.price}</span>
                    <span className="text-xs text-slate-500 font-semibold">/ forever</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{plan.sub}</p>
                </div>
                <ul className="space-y-2 text-xs text-slate-700">
                  {plan.items.map((it) => (
                    <li key={it} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{it}</span>
                    </li>
                  ))}
                </ul>
              </div>
              {plan.href.startsWith("http") ? (
                <a
                  href={plan.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 hover:bg-slate-800 px-4 py-3 text-sm font-bold text-white"
                >
                  {plan.cta}
                  <ArrowRight className="w-4 h-4" />
                </a>
              ) : (
                <Link
                  href={plan.href}
                  className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold ${
                    plan.highlight
                      ? "btn-orange"
                      : "border border-orange-300 bg-white hover:bg-[#FFF2E8] text-[#C2410C]"
                  }`}
                >
                  {plan.cta}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          ))}
        </section>

        <SavingsCalculator />
      </main>
      <SiteFooter />
    </div>
  );
}
