import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, XCircle, ArrowRight } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `${SITE_NAME} vs Enterprise AI Firewalls — $0 BYOK Comparison`,
  description:
    "Compare KillLatch's $0 MIT-licensed BYOK runtime firewall against enterprise AI gateway contracts.",
  alternates: { canonical: "/compare/killlatch-vs-enterprise" },
};

const ROWS = [
  ["Software Cost", "$0 MIT (Vercel + Supabase Free quotas)", "$2,000–$5,000+/mo contracts"],
  ["Setup Time", "1-line baseURL (~30 seconds)", "Weeks of sales calls & onboarding"],
  ["LLM API Keys", "Pass-through RAM only (never stored)", "Often vaulted on vendor servers"],
  ["Kill Switch & Budget Caps", "Included (Global + per-agent)", "Often enterprise-tier only"],
  ["Exact Response Cache", "Included (SHA-256 + savings tracker)", "Paid add-on"],
  ["Public Trust Page & Badge", "Included (/trust/[slug], opt-in)", "Not included"],
];

export default function CompareKillLatchEnterprisePage() {
  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      <SiteHeader />
      <main className="flex-1 mx-auto max-w-4xl w-full safe-x py-12 space-y-6">
        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-ink">
          {SITE_NAME} vs <span className="text-brand">Enterprise Firewalls</span>
        </h1>
        <p className="text-base text-ink-muted">
          Why solo founders, indie hackers, and small teams pick a transparent $0 BYOK stack over heavy enterprise contracts.
        </p>
        <div className="glass-card rounded-3xl overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-line bg-subtle font-mono text-[11px] uppercase text-ink-subtle">
                <th className="py-3 px-4">Feature</th>
                <th className="py-3 px-4 text-brand">{SITE_NAME} ($0 Core)</th>
                <th className="py-3 px-4">Enterprise Vendors</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {ROWS.map(([f, kl, ent]) => (
                <tr key={f}>
                  <td className="py-3 px-4 font-bold text-ink">{f}</td>
                  <td className="py-3 px-4 text-mint font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      {kl}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-ink-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <XCircle className="w-4 h-4 text-crimson shrink-0" />
                      {ent}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Link
          href="/login?mode=signup"
          className="inline-flex items-center gap-2 rounded-2xl btn-orange px-6 py-3 text-sm font-bold"
        >
          Start with {SITE_NAME} <ArrowRight className="w-4 h-4" />
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
