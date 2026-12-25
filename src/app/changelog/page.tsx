import type { Metadata } from "next";
import { SiteHeader, SiteFooter } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: "Changelog — AgentGate",
  description: "Public changelog of shipped AgentGate shields, pages, and free AI security tools.",
};

const RELEASES = [
  { ver: "v6.0", date: "Dec 25, 2026", title: "Master Overhaul: Obsidian/Orange/White UI, 10 Pages & Proxy v6", items: ["Deep Obsidian (#0B0D12), Signal Orange (#FF5A1F) & Crisp White theme with Dark/Light toggle", "Secret Leak Blocker (sk-, ghp_, AIza, AWS, Stripe, Slack, Supabase)", "SHA-256 Exact Response Cache + Dollars Saved KPI + X-AgentGate-Saved-USD header", "Automatic Fallback Provider Routing + Auto-Downgrade Model at 80% budget cap", "Custom Regex Rule Builder (/api/rules) + 1-Click Turn Into Rule from Ledger", "Downloadable 1200×630 Share Catch PNG Scorecards via HTML5 Canvas", "Public /trust/[agent_id] verification pages & dynamic /api/badge/[agent_id] SVGs", "Free AI Security Tools Hub (/tools), /docs, /free, /protect/* SEO pages & Telegram alerts"] },
  { ver: "v5.0", date: "Dec 24, 2026", title: "Production Readiness, PWA & Status Probes", items: ["Dynamic OpenGraph image, PWA manifest, robots.txt, sitemap.xml", "Live /status latency probes & /pricing Savings Calculator", "Self-hosted /api/badge SVG endpoint & vercel.json security headers"] },
  { ver: "v4.0", date: "Dec 24, 2026", title: "Connectors Hub, Compare Lab & 49s Demo Video", items: ["9 MCP configs + Live MCP Ping + Without vs With Compare Lab", "EnvGuard .env scanner + 12 Prompt Templates + Cmd+K Command Palette"] },
  { ver: "v3.0", date: "Dec 24, 2026", title: "Context Pilot, CodeWall & MV3 Chrome Extension", items: ["Zero-API-key Prompt Shield, Context Vault, Goal Queues & CodeWall static reviewer"] },
];

export default function ChangelogPage() {
  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink">
      <SiteHeader />
      <main className="flex-1 mx-auto max-w-4xl w-full safe-x py-12 space-y-6">
        <h1 className="text-3xl sm:text-4xl font-black text-ink">Public Changelog</h1>
        <div className="space-y-4">
          {RELEASES.map((r) => (
            <article key={r.ver} className="glass-card rounded-3xl p-6 space-y-3">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="rounded-full bg-brand/15 border border-brand/45 px-3 py-0.5 text-xs font-mono font-bold text-brand">{r.ver}</span>
                <span className="text-xs font-mono text-ink-subtle">{r.date}</span>
              </div>
              <h2 className="text-lg font-black text-ink">{r.title}</h2>
              <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-ink-muted">
                {r.items.map((i) => <li key={i}>{i}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
