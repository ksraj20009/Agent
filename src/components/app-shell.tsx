"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bot,
  BookOpen,
  PanelLeftClose,
  PanelLeftOpen,
  LayoutDashboard,
  LogOut,
  ScrollText,
  ShieldCheck,
  ShieldAlert,
  Workflow,
  Wrench,
  Clock3,
  HeartHandshake,
} from "lucide-react";
import { KillLatchLogo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { createClient } from "@/lib/supabase/client";

const PRIMARY_NAV = [
  { href: "/dashboard", label: "Overview", shortLabel: "Overview", icon: LayoutDashboard },
  { href: "/workflows", label: "Workflows", shortLabel: "Flows", icon: Workflow },
  { href: "/agents", label: "Agents", shortLabel: "Agents", icon: Bot },
  { href: "/approvals", label: "Approvals", shortLabel: "Queue", icon: Clock3 },
  { href: "/ledger", label: "Ledger", shortLabel: "Ledger", icon: ScrollText },
];

const SECONDARY_NAV = [
  { href: "/security", label: "Guardrails", icon: ShieldCheck },
  { href: "/tools", label: "Tools Hub", icon: Wrench },
  { href: "/docs", label: "Docs", icon: BookOpen },
  { href: "/free", label: "Free Forever", icon: HeartHandshake },
  { href: "/status", label: "Status", icon: Activity },
];

export function AppShell({
  children,
  userEmail,
  masterKillActive = false,
  pendingCount = 0,
  title,
  subtitle,
  headerRight,
  hideStatusPill = false,
}: {
  children: React.ReactNode;
  userEmail?: string;
  masterKillActive?: boolean;
  pendingCount?: number;
  title?: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  hideStatusPill?: boolean;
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
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-line bg-surface shrink-0 transition-[width] duration-200 sticky top-0 h-dvh ${
          collapsed ? "w-[68px]" : "w-[228px]"
        }`}
      >
        <div className={`h-14 border-b border-line flex items-center ${collapsed ? "justify-center px-2" : "justify-between px-4"}`}>
          <Link href="/" className="flex items-center gap-2 min-w-0 rounded-lg" aria-label="KillLatch home">
            <KillLatchLogo size={26} danger={masterKillActive} />
            {!collapsed && (
              <span className="font-semibold text-[15px] tracking-tight text-ink truncate">
                KillLatch
              </span>
            )}
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="w-7 h-7 min-h-[28px] rounded-md text-ink-subtle hover:text-ink hover:bg-subtle flex items-center justify-center shrink-0 transition cursor-pointer"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        <nav aria-label="Console navigation" className="flex-1 overflow-y-auto px-2.5 py-4 space-y-6">
          <div className="space-y-0.5">
            {!collapsed && (
              <div className="px-2.5 pb-1.5 text-[11px] font-medium text-ink-subtle">
                Console
              </div>
            )}
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  title={collapsed ? item.label : undefined}
                  className={`relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition ${
                    collapsed ? "justify-center" : ""
                  } ${
                    active
                      ? "bg-subtle text-ink border border-line"
                      : "text-ink-muted hover:bg-subtle/60 hover:text-ink border border-transparent"
                  }`}
                >
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-brand"
                    />
                  )}
                  <Icon className={`w-4 h-4 shrink-0 ${active ? "text-brand" : ""}`} />
                  {!collapsed && <span className="truncate flex-1">{item.label}</span>}
                  {!collapsed && item.href === "/approvals" && pendingCount > 0 && (
                    <span className="rounded-full bg-crimson/15 text-crimson border border-crimson/30 text-[10px] font-mono font-semibold px-1.5 py-0.5 tabular leading-none">
                      {pendingCount}
                    </span>
                  )}
                  {collapsed && item.href === "/approvals" && pendingCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-crimson" />
                  )}
                </Link>
              );
            })}
          </div>

          <div className="space-y-0.5 pt-4 border-t border-line">
            {!collapsed && (
              <div className="px-2.5 pb-1.5 text-[11px] font-medium text-ink-subtle">
                Resources
              </div>
            )}
            {SECONDARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition ${
                    collapsed ? "justify-center" : ""
                  } ${
                    active
                      ? "bg-subtle text-ink"
                      : "text-ink-muted hover:bg-subtle/60 hover:text-ink"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="p-2.5 border-t border-line space-y-2">
          {collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="w-full h-9 rounded-lg text-ink-subtle hover:text-ink hover:bg-subtle flex items-center justify-center transition cursor-pointer"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          )}
          {!collapsed && (
            <div className="px-2.5 py-1.5 flex items-center gap-2 text-[11px] font-medium">
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${masterKillActive ? "bg-crimson" : "bg-mint"}`}
                aria-hidden="true"
              />
              <span className={masterKillActive ? "text-crimson" : "text-ink-muted"}>
                {masterKillActive ? "Master kill active" : "All systems operational"}
              </span>
            </div>
          )}
          {!collapsed && userEmail && (
            <div className="px-2.5 py-1 text-[11px] text-ink-subtle truncate" title={userEmail}>
              {userEmail}
            </div>
          )}
          <div className={`flex items-center gap-1.5 ${collapsed ? "flex-col" : ""}`}>
            <ThemeToggle compact={collapsed} />
            <button
              type="button"
              onClick={handleSignOut}
              title="Sign out"
              aria-label="Sign out"
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-line bg-surface text-xs font-medium text-ink-muted hover:text-crimson hover:border-crimson/40 transition cursor-pointer ${
                collapsed ? "w-9 h-9 min-h-[36px]" : "flex-1 px-2.5 py-1.5"
              }`}
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              {!collapsed && <span>Sign out</span>}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header
          className={`sticky top-0 z-20 h-14 border-b backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3 transition-colors ${
            masterKillActive
              ? "border-crimson/40 bg-crimson/10"
              : "border-line bg-canvas/85"
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Link href="/" className="lg:hidden inline-flex items-center shrink-0" aria-label="KillLatch home">
              <KillLatchLogo size={26} danger={masterKillActive} />
            </Link>
            <div className="min-w-0 flex items-baseline gap-2.5">
              {title ? (
                <h1 className="text-[15px] font-semibold tracking-tight text-ink truncate">
                  {title}
                </h1>
              ) : (
                <span className="font-semibold text-[15px] text-ink lg:hidden">
                  KillLatch
                </span>
              )}
              {subtitle && (
                <p className="hidden xl:block text-xs text-ink-subtle truncate max-w-md">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!hideStatusPill && (
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
                  masterKillActive
                    ? "border-crimson/40 bg-crimson/10 text-crimson"
                    : "border-line bg-surface text-ink-muted"
                }`}
              >
                {masterKillActive ? (
                  <ShieldAlert className="w-3.5 h-3.5 text-crimson shrink-0" aria-hidden="true" />
                ) : (
                  <span className="w-1.5 h-1.5 rounded-full bg-mint shrink-0" aria-hidden="true" />
                )}
                {masterKillActive ? "All agents frozen" : "Firewall live"}
              </span>
            )}
            <div className="lg:hidden">
              <ThemeToggle compact />
            </div>
            {headerRight}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-12 max-w-[1360px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile console navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-line bg-surface/95 backdrop-blur-md px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] grid grid-cols-5 gap-0.5"
      >
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`relative flex flex-col items-center justify-center rounded-lg py-1.5 px-1 text-[10px] font-medium transition ${
                active ? "text-ink bg-subtle" : "text-ink-muted hover:text-ink"
              }`}
            >
              <Icon className={`w-4 h-4 mb-0.5 ${active ? "text-brand" : ""}`} />
              <span className="truncate max-w-full">{item.shortLabel}</span>
              {item.href === "/approvals" && pendingCount > 0 && (
                <span className="absolute top-0.5 right-2 min-w-[15px] h-[15px] px-1 rounded-full bg-crimson text-white text-[9px] font-mono font-semibold flex items-center justify-center leading-none">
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
