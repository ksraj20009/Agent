import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AgentWallLogo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

export function SiteHeader({ active }: { active?: string }) {
  const nav = [
    { href: "/workflows", label: "Workflows" },
    { href: "/tools", label: "Free Tools" },
    { href: "/docs", label: "Docs" },
    { href: "/security", label: "Security" },
    { href: "/free", label: "$0 Free" },
    { href: "/status", label: "Status" },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur-xl safe-top">
      <div className="mx-auto max-w-6xl safe-x pb-3 flex items-center justify-between gap-2 sm:gap-3">
        <div className="flex items-center gap-2.5 shrink-0">
          <Link href="/" className="inline-flex items-center gap-2 shrink-0">
            <AgentWallLogo size={32} />
            <div className="leading-tight">
              <span className="font-black tracking-tight text-ink text-base sm:text-lg">
                Agent<span className="text-brand">Wall</span>
              </span>
              <span className="hidden sm:block text-[9px] font-mono font-bold uppercase tracking-[0.16em] text-ink-muted">
                AI Firewall v7
              </span>
            </div>
          </Link>
          <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-brand/40 bg-brand/10 px-2.5 py-0.5 text-[10px] font-mono font-bold text-brand tracking-wider uppercase whitespace-nowrap">
            <span className="relative flex h-2 w-2">
              <span className="beacon-ring absolute inline-flex h-full w-full rounded-full bg-brand opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-brand" />
            </span>
            AgentWall Active
          </span>
        </div>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-0.5">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-xl px-3 py-1.5 text-sm font-semibold transition whitespace-nowrap ${
                active === item.href
                  ? "bg-brand/15 text-brand"
                  : "text-ink-muted hover:bg-surface hover:text-ink"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <ThemeToggle compact />
          <Link
            href="/tools"
            className="md:hidden inline-flex items-center rounded-xl border border-line bg-surface px-2.5 py-2 text-xs font-semibold text-ink-muted whitespace-nowrap"
          >
            Tools
          </Link>
          <Link
            href="/login"
            className="hidden sm:inline-flex items-center rounded-xl border border-line bg-surface px-3 py-2 text-sm font-semibold text-ink hover:border-brand/60 transition whitespace-nowrap"
          >
            Sign in
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1 rounded-xl btn-orange px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold whitespace-nowrap"
          >
            Console
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-surface py-10 safe-x mt-10">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 text-xs">
          <div className="space-y-2.5">
            <Link href="/" className="inline-flex items-center gap-2">
              <AgentWallLogo size={26} />
              <span className="font-black text-base text-ink">
                Agent<span className="text-brand">Wall</span>
              </span>
            </Link>
            <p className="text-ink-muted leading-relaxed">
              The 100% free runtime firewall, multi-agent workflow studio, kill-switch, PII redactor, secret leak blocker, and MCP connector for every AI agent.
            </p>
          </div>

          <div className="space-y-2">
            <div className="font-mono font-black uppercase tracking-wider text-ink text-[10px]">
              Platform
            </div>
            <ul className="space-y-1.5 text-ink-muted">
              <li><Link href="/dashboard" className="hover:text-brand">Command Center</Link></li>
              <li><Link href="/workflows" className="hover:text-brand">Workflows Studio</Link></li>
              <li><Link href="/agents" className="hover:text-brand">Agent Studio</Link></li>
              <li><Link href="/approvals" className="hover:text-brand">Pending Approvals</Link></li>
              <li><Link href="/ledger" className="hover:text-brand">Live Action Ledger</Link></li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="font-mono font-black uppercase tracking-wider text-ink text-[10px]">
              Developers &amp; Trust
            </div>
            <ul className="space-y-1.5 text-ink-muted">
              <li><Link href="/docs" className="hover:text-brand">1-Line Integration Docs</Link></li>
              <li><Link href="/tools" className="hover:text-brand">Free AI Security Tools</Link></li>
              <li><Link href="/security" className="hover:text-brand">Inline Guardrails &amp; Trust</Link></li>
              <li><Link href="/free" className="hover:text-brand">Free Forever ($0 Catch)</Link></li>
              <li><Link href="/status" className="hover:text-brand">System Status</Link></li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="font-mono font-black uppercase tracking-wider text-ink text-[10px]">
              Compare &amp; Legal
            </div>
            <ul className="space-y-1.5 text-ink-muted">
              <li><Link href="/compare/agentwall-vs-enterprise" className="hover:text-brand">AgentWall vs Enterprise</Link></li>
              <li><Link href="/protect/openai" className="hover:text-brand">Protect OpenAI / Groq / MCP</Link></li>
              <li><Link href="/changelog" className="hover:text-brand">Changelog</Link></li>
              <li><Link href="/privacy" className="hover:text-brand">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-brand">Terms &amp; Acceptable Use</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-5 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-ink-subtle">
          <span>© 2026 AgentWall · X-Protected-By: AgentWall-Firewall</span>
          <span>100% Free Forever · Zero LLM Keys Stored · BYOK Pass-Through</span>
        </div>
      </div>
    </footer>
  );
}
