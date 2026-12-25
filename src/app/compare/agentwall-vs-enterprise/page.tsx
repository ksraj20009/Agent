import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, XCircle, ArrowRight } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "AgentWall vs Enterprise AI Firewalls — Free BYOK Comparison",
  description: "Why free zero-key-storage BYOK beats $50,000/yr enterprise AI firewall contracts.",
};

const ROWS = [
  ["Monthly Cost", "$0 Forever (Free Hosting + Free Postgres)", "$2,000–$5,000+/mo contracts"],
  ["Setup Time", "30 seconds (1-line baseURL)", "Weeks of sales calls & onboarding"],
  ["LLM API Keys", "Pass-through RAM only (never stored)", "Often vaulted on vendor servers"],
  ["Multi-Agent Workflows", "Included (Parallel & Sequential Studio)", "Rare or paid enterprise add-on"],
  ["Kill Switch & Budget Caps", "Included (Global + per-agent)", "Often enterprise-tier only"],
  ["Exact Response Cache", "Included (SHA-256 + savings tracker)", "Paid add-on"],
  ["Public Trust Page & Badge", "Included (/trust/[agent_id])", "Not included"],
];

export default function CompareEnterprisePage() {
  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      <SiteHeader />
      <main className="flex-1 mx-auto max-w-4xl w-full safe-x py-12 space-y-6">
        <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-ink">
          AgentWall vs <span className="text-brand">Enterprise Firewalls</span>
        </h1>
        <p className="text-base text-ink-muted">
          Why solo founders, indie hackers, and agencies pick $0 BYOK over $50k/yr contracts.
        </p>
        <div className="glass-card rounded-3xl overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-line bg-subtle font-mono text-[11px] uppercase text-ink-subtle">
                <th className="py-3 px-4">Feature</th>
                <th className="py-3 px-4 text-brand">AgentWall ($0)</th>
                <th className="py-3 px-4">Enterprise Vendors</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {ROWS.map(([f, aw, ent]) => (
                <tr key={f}>
                  <td className="py-3 px-4 font-bold text-ink">{f}</td>
                  <td className="py-3 px-4 text-mint font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      {aw}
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
        <div className="flex flex-wrap gap-3">
          <Link href="/login?mode=signup" className="inline-flex items-center gap-2 rounded-2xl btn-orange px-6 py-3 text-sm font-bold">
            Switch to Free AgentWall <ArrowRight className="w-4 h-4" />
          </Link>
          <Link href="/workflows" className="inline-flex items-center gap-2 rounded-2xl border border-line bg-surface px-6 py-3 text-sm font-bold text-ink hover:border-brand/60">
            Try Multi-Agent Workflows
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
