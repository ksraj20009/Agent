"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bot,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock3,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  Workflow,
  Wrench,
} from "lucide-react";
import { AgentWallLogo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { createClient } from "@/lib/supabase/client";

const PRIMARY_NAV = [
  { href: "/dashboard", label: "Command", shortLabel: "Home", icon: LayoutDashboard },
  { href: "/workflows", label: "Workflows", shortLabel: "Flows", icon: Workflow },
  { href: "/agents", label: "Agent Studio", shortLabel: "Agents", icon: Bot },
  { href: "/approvals", label: "Approvals", shortLabel: "Queue", icon: Clock3 },
  { href: "/ledger", label: "Action Ledger", shortLabel: "Ledger", icon: ScrollText },
];

const SECONDARY_NAV = [
  { href: "/security", label: "Guardrails", icon: ShieldCheck },
  { href: "/tools", label: "Free Tools Hub", icon: Wrench },
  { href: "/docs", label: "1-Line Docs", icon: BookOpen },
  { href: "/free", label: "Free Forever ($0)", icon: HeartHandshake },
  { href: "/status", label: "System Status", icon: Activity },
];

export function AppShell({
  children,
  userEmail,
  masterKillActive = false,
  pendingCount = 0,
  title,
  subtitle,
  headerRight,
}: {
  children: React.ReactNode;
  userEmail?: string;
  masterKillActive?: boolean;
  pendingCount?: number;
  title?: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);

  async function handleSignOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-dvh flex bg-canvas text-ink">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-line bg-surface shrink-0 transition-all duration-200 sticky top-0 h-dvh ${
          collapsed ? "w-[74px]" : "w-[244px]"
        }`}
      >
        <div className="h-16 px-4 border-b border-line flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <AgentWallLogo size={30} />
            {!collapsed && (
              <div className="leading-tight truncate">
                <span className="font-black text-base tracking-tight text-ink">
                  Agent<span className="text-brand">Wall</span>
                </span>
                <span className="block text-[9px] font-mono uppercase tracking-[0.16em] text-ink-subtle">
                  Firewall Console
                </span>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="w-7 h-7 min-h-[28px] rounded-lg border border-line bg-subtle text-ink-muted hover:text-ink flex items-center justify-center shrink-0"
          >
            {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-5">
          <div className="space-y-1">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[10px] font-mono font-bold uppercase tracking-wider text-ink-subtle">
                Firewall
              </div>
            )}
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                    active
                      ? "bg-brand/15 text-brand border border-brand/30"
                      : "text-ink-muted hover:bg-subtle hover:text-ink border border-transparent"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate flex-1">{item.label}</span>}
                  {!collapsed && item.href === "/approvals" && pendingCount > 0 && (
                    <span className="rounded-full bg-crimson text-white text-[10px] font-mono font-bold px-1.5 py-0.5 tabular">
                      {pendingCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="space-y-1 pt-3 border-t border-line">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[10px] font-mono font-bold uppercase tracking-wider text-ink-subtle">
                Ecosystem
              </div>
            )}
            {SECONDARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-brand/15 text-brand"
                      : "text-ink-muted hover:bg-subtle hover:text-ink"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="p-3 border-t border-line space-y-2">
          {!collapsed && userEmail && (
            <div className="px-2.5 py-1.5 rounded-lg bg-subtle border border-line text-[11px] font-mono text-ink-muted truncate">
              {userEmail}
            </div>
          )}
          <div className={`flex items-center gap-2 ${collapsed ? "flex-col" : ""}`}>
            <ThemeToggle compact={collapsed} />
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-subtle px-2.5 py-1.5 text-xs font-semibold text-ink-muted hover:text-crimson hover:border-crimson/50 transition"
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              {!collapsed && <span>Sign out</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 min-h-16 border-b border-line bg-canvas/90 backdrop-blur-xl px-4 sm:px-6 safe-top flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Link href="/" className="lg:hidden inline-flex items-center gap-2 shrink-0">
              <AgentWallLogo size={28} />
            </Link>
            <div className="min-w-0">
              {title ? (
                <h1 className="text-base sm:text-lg font-black tracking-tight text-ink truncate">
                  {title}
                </h1>
              ) : (
                <span className="font-black text-base text-ink lg:hidden">
                  Agent<span className="text-brand">Wall</span>
                </span>
              )}
              {subtitle && (
                <p className="hidden sm:block text-xs text-ink-muted truncate">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider whitespace-nowrap ${
                masterKillActive
                  ? "border-crimson/60 bg-crimson/15 text-crimson"
                  : "border-brand/45 bg-brand/12 text-brand"
              }`}
            >
              {masterKillActive ? (
                <ShieldAlert className="w-3 h-3 shrink-0" />
              ) : (
                <span className="relative flex h-2 w-2">
                  <span className="beacon-ring absolute inline-flex h-full w-full rounded-full bg-brand opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-brand" />
                </span>
              )}
              <span className="hidden sm:inline">
                {masterKillActive ? "Kill Switch Active" : "AgentWall Active"}
              </span>
              <span className="sm:hidden">{masterKillActive ? "FROZEN" : "ACTIVE"}</span>
            </span>
            <div className="lg:hidden">
              <ThemeToggle compact />
            </div>
            {headerRight}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 py-5 sm:py-6 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-line bg-surface/95 backdrop-blur-xl px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] grid grid-cols-5 gap-0.5"
      >
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition min-h-[44px] ${
                active ? "text-brand bg-brand/10" : "text-ink-muted hover:text-ink"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-full">{item.shortLabel}</span>
              {item.href === "/approvals" && pendingCount > 0 && (
                <span className="absolute top-1 right-2.5 h-4 min-w-4 rounded-full bg-crimson text-white text-[9px] font-mono font-bold flex items-center justify-center px-1">
                  {pendingCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
