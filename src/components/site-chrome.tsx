"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";
import { AgentGateLogo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";

const NAV_LINKS = [
  { href: "/workflows", label: "Workflows" },
  { href: "/tools", label: "Tools" },
  { href: "/docs", label: "Docs" },
  { href: "/security", label: "Security" },
  { href: "/status", label: "Status" },
];

export function SiteHeader({ active }: { active?: string }) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/85 backdrop-blur-md">
      <div className="mx-auto max-w-6xl safe-x h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-7 min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-2 shrink-0 rounded-lg"
            aria-label="KillLatch home"
          >
            <AgentGateLogo size={26} />
            <span className="font-semibold tracking-tight text-ink text-[15px]">
              KillLatch
            </span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
            {NAV_LINKS.map((item) => {
              const isCurrent = active === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isCurrent ? "page" : undefined}
                  className={`relative rounded-lg px-3 py-1.5 text-[13px] font-medium transition whitespace-nowrap ${
                    isCurrent
                      ? "text-ink bg-subtle border border-line"
                      : "text-ink-muted hover:text-ink hover:bg-subtle/70 border border-transparent"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <ThemeToggle compact />
          <Link
            href="/login"
            className="hidden sm:inline-flex items-center rounded-lg px-3 py-1.5 text-[13px] font-medium text-ink-muted hover:text-ink transition whitespace-nowrap"
          >
            Sign in
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg btn-orange px-3.5 py-1.5 text-[13px] font-medium whitespace-nowrap"
          >
            Console
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-expanded={menuOpen}
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-line bg-surface text-ink-muted hover:text-ink cursor-pointer"
          >
            {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-line bg-surface safe-x py-3 space-y-1"
        >
          {NAV_LINKS.map((item) => {
            const isCurrent = active === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isCurrent ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
                className={`block rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isCurrent
                    ? "bg-subtle text-ink border border-line"
                    : "text-ink-muted hover:bg-subtle hover:text-ink"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <div className="pt-2 mt-2 border-t border-line flex flex-col gap-1">
            <Link
              href="/free"
              onClick={() => setMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-ink-muted hover:bg-subtle hover:text-ink"
            >
              Free Forever
            </Link>
            <Link
              href="/login"
              onClick={() => setMenuOpen(false)}
              className="block rounded-lg px-3 py-2 text-sm font-medium text-ink-muted hover:bg-subtle hover:text-ink sm:hidden"
            >
              Sign in
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-canvas py-12 safe-x mt-16">
      <div className="mx-auto max-w-6xl space-y-10">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-8 text-[13px]">
          <div className="space-y-3">
            <Link href="/" className="inline-flex items-center gap-2">
              <AgentGateLogo size={24} />
              <span className="font-semibold text-[15px] tracking-tight text-ink">
                KillLatch
              </span>
            </Link>
            <p className="text-ink-muted leading-relaxed text-[13px] max-w-[240px]">
              Lightweight runtime firewall, kill switch, and budget caps for AI agents. Free forever, zero keys stored.
            </p>
          </div>

          <div className="space-y-3">
            <div className="font-medium text-ink text-xs">Platform</div>
            <ul className="space-y-2 text-ink-muted">
              <li><Link href="/dashboard" className="hover:text-ink transition">Overview</Link></li>
              <li><Link href="/workflows" className="hover:text-ink transition">Workflows</Link></li>
              <li><Link href="/agents" className="hover:text-ink transition">Agents</Link></li>
              <li><Link href="/approvals" className="hover:text-ink transition">Approvals</Link></li>
              <li><Link href="/ledger" className="hover:text-ink transition">Ledger</Link></li>
              <li><Link href="/tools" className="hover:text-ink transition">Security Tools</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <div className="font-medium text-ink text-xs">Developers</div>
            <ul className="space-y-2 text-ink-muted">
              <li><Link href="/docs" className="hover:text-ink transition">Documentation</Link></li>
              <li><Link href="/security" className="hover:text-ink transition">Guardrails &amp; Trust</Link></li>
              <li><Link href="/free" className="hover:text-ink transition">Free Architecture</Link></li>
              <li><Link href="/guide" className="hover:text-ink transition">Guide &amp; Demo</Link></li>
              <li><Link href="/status" className="hover:text-ink transition">System Status</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <div className="font-medium text-ink text-xs">Resources</div>
            <ul className="space-y-2 text-ink-muted">
              <li><Link href="/compare/killlatch-vs-enterprise" className="hover:text-ink transition">Compare</Link></li>
              <li><Link href="/protect/openai" className="hover:text-ink transition">Provider Guides</Link></li>
              <li><Link href="/changelog" className="hover:text-ink transition">Changelog</Link></li>
              <li><Link href="/privacy" className="hover:text-ink transition">Privacy</Link></li>
              <li><Link href="/terms" className="hover:text-ink transition">Terms</Link></li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-line flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-ink-subtle">
          <span>© 2026 KillLatch</span>
          <span className="font-mono text-[11px]">Zero LLM keys stored · BYOK pass-through</span>
        </div>
      </div>
    </footer>
  );
}
