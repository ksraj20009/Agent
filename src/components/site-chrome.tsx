import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AgentGateLogo } from "@/components/logo";

export function SiteHeader({ active }: { active?: string }) {
  const nav = [
    { href: "/guide", label: "Guide" },
    { href: "/pricing", label: "Pricing" },
    { href: "/security", label: "Security" },
    { href: "/status", label: "Status" },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-orange-100 bg-white/92 backdrop-blur-xl safe-top">
      <div className="mx-auto max-w-6xl safe-x pb-3 flex items-center justify-between gap-2 sm:gap-3">
        <Link href="/" className="inline-flex items-center gap-2 sm:gap-2.5 shrink-0">
          <AgentGateLogo size={32} />
          <div className="leading-tight">
            <span className="font-black tracking-tight text-slate-950 text-base sm:text-lg">
              Agent<span className="text-[#FF5500]">Wall</span>
            </span>
            <span className="hidden sm:block text-[10px] font-mono font-bold uppercase tracking-[0.15em] text-slate-500">
              Security Firewall
            </span>
          </div>
        </Link>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`rounded-xl px-3 py-1.5 text-sm font-semibold transition whitespace-nowrap ${
                active === item.href
                  ? "bg-[#FFF2E8] text-[#C2410C]"
                  : "text-slate-600 hover:bg-orange-50 hover:text-[#C2410C]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <Link
            href="/guide"
            className="md:hidden inline-flex items-center rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 whitespace-nowrap"
          >
            Guide
          </Link>
          <Link
            href="/login"
            className="hidden sm:inline-flex items-center rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:border-orange-300 hover:text-[#C2410C] transition whitespace-nowrap"
          >
            Sign in
          </Link>
          <Link
            href="/login?mode=signup"
            className="inline-flex items-center gap-1 rounded-xl btn-orange px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold whitespace-nowrap"
          >
            Start Free
            <ArrowRight className="w-3.5 h-3.5 shrink-0" />
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-orange-100 bg-white py-10 safe-x mt-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 text-xs">
          <div className="space-y-2.5">
            <Link href="/" className="inline-flex items-center gap-2">
              <AgentGateLogo size={26} />
              <span className="font-black text-base text-slate-950">
                Agent<span className="text-[#FF5500]">Wall</span>
              </span>
            </Link>
            <p className="text-slate-600 leading-relaxed">
              Runtime firewall, MCP connector, CodeWall reviewer, EnvGuard scanner &amp; zero-API-key Prompt Shield.
            </p>
          </div>

          <div className="space-y-2">
            <div className="font-mono font-black uppercase tracking-wider text-slate-900 text-[10px]">
              Product
            </div>
            <ul className="space-y-1.5 text-slate-600">
              <li><Link href="/dashboard" className="hover:text-[#FF5500]">Control Plane</Link></li>
              <li><Link href="/guide" className="hover:text-[#FF5500]">User Guide &amp; Demo</Link></li>
              <li><Link href="/pricing" className="hover:text-[#FF5500]">Pricing ($0 Forever)</Link></li>
              <li>
                <a href="/agentwall-chrome-extension.zip" download className="hover:text-[#FF5500]">
                  Chrome Extension (.zip)
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="font-mono font-black uppercase tracking-wider text-slate-900 text-[10px]">
              Trust &amp; Legal
            </div>
            <ul className="space-y-1.5 text-slate-600">
              <li><Link href="/security" className="hover:text-[#FF5500]">Security Center</Link></li>
              <li><Link href="/status" className="hover:text-[#FF5500]">System Status</Link></li>
              <li><Link href="/privacy" className="hover:text-[#FF5500]">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-[#FF5500]">Terms &amp; Acceptable Use</Link></li>
            </ul>
          </div>

          <div className="space-y-2">
            <div className="font-mono font-black uppercase tracking-wider text-slate-900 text-[10px]">
              Deploy &amp; Source
            </div>
            <ul className="space-y-1.5 text-slate-600">
              <li>
                <a
                  href="https://vercel.com/new/import?s=https://github.com/ksraj20009/Agent"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#FF5500]"
                >
                  Deploy on Vercel Free ↗
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/ksraj20009/Agent"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#FF5500]"
                >
                  GitHub Repo ↗
                </a>
              </li>
              <li><Link href="/api/badge?label=AgentWall&status=ACTIVE" className="hover:text-[#FF5500]">Live SVG Badge</Link></li>
              <li><a href="/agentwall-demo.webm" download className="hover:text-[#FF5500]">Demo Video (.webm)</a></li>
            </ul>
          </div>
        </div>

        <div className="pt-5 border-t border-orange-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
          <span>© 2026 AgentWall · Compatible with AgentGate Firewall Headers</span>
          <span>100% ToS-Safe · Zero LLM Keys Stored · ₹0 Free-Tier Stack</span>
        </div>
      </div>
    </footer>
  );
}
