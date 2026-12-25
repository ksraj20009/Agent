"use client";

import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  LogOut,
  ShieldCheck,
  ShieldAlert,
  Activity,
  FlaskConical,
  Cpu,
  OctagonAlert,
  Loader2,
  Copy,
  Check,
  BarChart3,
  Bell,
  Sparkles,
  FileCode2,
  Plug,
  GitCompareArrows,
  Search,
  X,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { createClient } from "@/lib/supabase/client";
import type {
  Agent,
  AgentDailySpend,
  AgentHourlySpend,
  AgentWithSpend,
  AlertWebhook,
  AuditEvent,
  PendingApproval,
  PolicyTemplate,
  RequestLog,
} from "@/lib/types";
import type { PolicyBlueprint } from "@/lib/security-shields";
import type { ContextProfile } from "@/lib/context-engine";
import { AgentGateLogo } from "@/components/logo";
import { KpiGrid } from "@/components/kpi-grid";
import { AgentCard } from "@/components/agent-card";
import { AgentModal } from "@/components/agent-modal";
import { SnippetModal } from "@/components/snippet-modal";
import { DeleteAgentDialog } from "@/components/delete-agent-dialog";
import { ApprovalsQueue } from "@/components/approvals-queue";
import { LedgerTable } from "@/components/ledger-table";
import { FirewallTester } from "@/components/firewall-tester";
import { AnalyticsPanel } from "@/components/analytics-panel";
import { PoliciesAlertsPanel } from "@/components/policies-alerts-panel";
import {
  ContextPilotPanel,
  type GoalQueueItem,
  type PromptHistoryItem,
} from "@/components/context-pilot-panel";
import { CodeReviewPanel, type SavedCodeReview } from "@/components/code-review-panel";
import { CompareLabPanel } from "@/components/compare-lab-panel";
import { ConnectorsHubPanel } from "@/components/connectors-hub-panel";
import { TactileSwitch } from "@/components/tactile-switch";

type DashTab =
  | "agents"
  | "connect"
  | "compare"
  | "pilot"
  | "review"
  | "analytics"
  | "approvals"
  | "ledger"
  | "alerts"
  | "tester";

const QUICK_COMMANDS: Array<{ id: DashTab | "guide" | "ext"; label: string; desc: string }> = [
  { id: "agents", label: "Agents", desc: "Manage protected agents & kill switches" },
  { id: "connect", label: "Connectors Hub", desc: "Antigravity, Claude Code, OpenCode, Cursor MCP configs + Ping Test" },
  { id: "compare", label: "Compare Lab", desc: "Run Without vs. With AgentWall side-by-side" },
  { id: "pilot", label: "Context Pilot", desc: "12 templates, Context Vault, PII scrub & Memory loop" },
  { id: "review", label: "Code Review & EnvGuard", desc: "CodeRabbit-style scan + .env NEXT_PUBLIC_ leak check" },
  { id: "analytics", label: "Analytics", desc: "7-day spend, tokens & blocked calls" },
  { id: "approvals", label: "Approvals Queue", desc: "Approve or reject held tool calls" },
  { id: "ledger", label: "Action Ledger", desc: "Real-time request log & CSV/JSON export" },
  { id: "alerts", label: "Policies & Alerts", desc: "Webhooks, blueprints & audit trail" },
  { id: "tester", label: "Test Firewall", desc: "Simulate loop, refund hold & kill switch" },
  { id: "guide", label: "Open User Guide & Demo", desc: "Video demo, ToS-safe matrix & Vercel deploy" },
  { id: "ext", label: "Download Chrome Extension", desc: "Safe MV3 extension (.zip) for web LLMs" },
];

const subscribeNoop = () => () => {};
const getClientOrigin = () => window.location.origin;
const getServerOrigin = () => "";

export function DashboardClient({
  userEmail,
  initialMasterKill,
  initialAgents,
  initialLogs,
  initialApprovals,
  initialWebhooks,
  initialPolicies,
  initialAuditEvents,
  initialContextProfile,
  initialPromptHistory,
  initialGoals,
  initialCodeReviews,
}: {
  userEmail: string;
  initialMasterKill: boolean;
  initialAgents: AgentWithSpend[];
  initialLogs: RequestLog[];
  initialApprovals: PendingApproval[];
  initialWebhooks: AlertWebhook[];
  initialPolicies: PolicyTemplate[];
  initialAuditEvents: AuditEvent[];
  initialContextProfile: ContextProfile;
  initialPromptHistory: PromptHistoryItem[];
  initialGoals: GoalQueueItem[];
  initialCodeReviews: SavedCodeReview[];
}) {
  const router = useRouter();
  const origin = useSyncExternalStore(subscribeNoop, getClientOrigin, getServerOrigin);
  const [tab, setTab] = useState<DashTab>("agents");
  const [masterKill, setMasterKill] = useState(initialMasterKill);
  const [togglingMaster, setTogglingMaster] = useState(false);

  const [agents, setAgents] = useState<AgentWithSpend[]>(initialAgents);
  const [logs, setLogs] = useState<RequestLog[]>(initialLogs);
  const [approvals, setApprovals] = useState<PendingApproval[]>(initialApprovals);
  const [webhooks, setWebhooks] = useState<AlertWebhook[]>(initialWebhooks);
  const [policies, setPolicies] = useState<PolicyTemplate[]>(initialPolicies);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>(initialAuditEvents);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedBaseUrl, setCopiedBaseUrl] = useState(false);
  const [toast, setToast] = useState<{ kind: "mint" | "crimson"; msg: string } | null>(null);

  const [agentModalOpen, setAgentModalOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AgentWithSpend | null>(null);
  const [snippetAgent, setSnippetAgent] = useState<AgentWithSpend | null>(null);
  const [deletingAgent, setDeletingAgent] = useState<AgentWithSpend | null>(null);

  // Command palette (Cmd/Ctrl + K)
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");

  useEffect(() => {
    document.body.classList.toggle("kill-active", masterKill);
    return () => {
      document.body.classList.remove("kill-active");
    };
  }, [masterKill]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const showToast = useCallback((kind: "mint" | "crimson", msg: string) => {
    setToast({ kind, msg });
    setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 3200);
  }, []);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const supabase = createClient();
      const now = new Date();
      const todayUtc = now.toISOString().slice(0, 10);
      const currentHourStart = new Date(
        Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours())
      ).toISOString();

      const [agentsRes, spendRes, hourlyRes, logsRes, approvalsRes, settingsRes, whRes, polRes, auditRes] =
        await Promise.all([
          supabase.from("agents").select("*").order("created_at", { ascending: false }),
          supabase.from("agent_daily_spend").select("*").eq("spend_date", todayUtc),
          supabase.from("agent_hourly_spend").select("*").eq("window_hour", currentHourStart),
          supabase.from("request_logs").select("*").order("created_at", { ascending: false }).limit(200),
          supabase.from("pending_approvals").select("*").order("created_at", { ascending: false }).limit(100),
          supabase.from("workspace_settings").select("master_kill_switch").maybeSingle(),
          supabase.from("alert_webhooks").select("*").order("created_at", { ascending: false }),
          supabase.from("policy_templates").select("*").order("created_at", { ascending: false }),
          supabase.from("audit_events").select("*").order("created_at", { ascending: false }).limit(150),
        ]);

      if (agentsRes.data) {
        const spendMap = new Map<string, AgentDailySpend>();
        for (const s of (spendRes.data ?? []) as AgentDailySpend[]) spendMap.set(s.agent_id, s);
        const hourlyMap = new Map<string, AgentHourlySpend>();
        for (const h of (hourlyRes.data ?? []) as AgentHourlySpend[]) hourlyMap.set(h.agent_id, h);

        setAgents(
          (agentsRes.data as Agent[]).map((a) => {
            const s = spendMap.get(a.id);
            const h = hourlyMap.get(a.id);
            return {
              ...a,
              daily_budget_usd: Number(a.daily_budget_usd),
              hourly_budget_usd: Number(a.hourly_budget_usd ?? 2),
              custom_input_price_per_1m:
                a.custom_input_price_per_1m !== null ? Number(a.custom_input_price_per_1m) : null,
              custom_output_price_per_1m:
                a.custom_output_price_per_1m !== null ? Number(a.custom_output_price_per_1m) : null,
              today_spend_usd: Number(s?.total_cost_usd ?? 0),
              today_requests: Number(s?.request_count ?? 0),
              today_blocked: Number(s?.blocked_count ?? 0),
              today_tokens: Number(s?.total_tokens ?? 0),
              hourly_spend_usd: Number(h?.total_cost_usd ?? 0),
            };
          })
        );
      }

      if (logsRes.data) setLogs(logsRes.data as RequestLog[]);
      if (approvalsRes.data) setApprovals(approvalsRes.data as PendingApproval[]);
      if (settingsRes.data) setMasterKill(Boolean(settingsRes.data.master_kill_switch));
      if (whRes.data) setWebhooks(whRes.data as AlertWebhook[]);
      if (polRes.data) setPolicies(polRes.data as PolicyTemplate[]);
      if (auditRes.data) setAuditEvents(auditRes.data as AuditEvent[]);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("agentwall-live")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "request_logs" }, (payload) => {
        const row = payload.new as RequestLog;
        setLogs((prev) => [row, ...prev.filter((r) => r.id !== row.id)].slice(0, 200));
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "pending_approvals" }, (payload) => {
        if (payload.eventType === "INSERT") {
          const row = payload.new as PendingApproval;
          setApprovals((prev) => [row, ...prev.filter((a) => a.id !== row.id)]);
        } else if (payload.eventType === "UPDATE") {
          const row = payload.new as PendingApproval;
          setApprovals((prev) => prev.map((a) => (a.id === row.id ? row : a)));
        }
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "agent_daily_spend" }, (payload) => {
        const todayUtc = new Date().toISOString().slice(0, 10);
        const row = payload.new as AgentDailySpend;
        if (!row || row.spend_date !== todayUtc) return;
        setAgents((prev) =>
          prev.map((a) =>
            a.id === row.agent_id
              ? {
                  ...a,
                  today_spend_usd: Number(row.total_cost_usd ?? 0),
                  today_requests: Number(row.request_count ?? 0),
                  today_blocked: Number(row.blocked_count ?? 0),
                  today_tokens: Number(row.total_tokens ?? 0),
                }
              : a
          )
        );
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "agent_hourly_spend" }, (payload) => {
        const row = payload.new as AgentHourlySpend;
        if (!row) return;
        setAgents((prev) =>
          prev.map((a) =>
            a.id === row.agent_id
              ? { ...a, hourly_spend_usd: Number(row.total_cost_usd ?? 0) }
              : a
          )
        );
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "audit_events" }, (payload) => {
        const row = payload.new as AuditEvent;
        setAuditEvents((prev) => [row, ...prev.filter((e) => e.id !== row.id)].slice(0, 150));
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "workspace_settings" }, (payload) => {
        const row = payload.new as { master_kill_switch?: boolean };
        if (typeof row?.master_kill_switch === "boolean") setMasterKill(row.master_kill_switch);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function toggleMasterKill(next: boolean) {
    setTogglingMaster(true);
    const prev = masterKill;
    setMasterKill(next);
    try {
      const res = await fetch("/api/settings/kill-switch", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ master_kill_switch: next }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to toggle Master Kill Switch.");
      setMasterKill(Boolean(data.master_kill_switch));
      showToast(
        data.master_kill_switch ? "crimson" : "mint",
        data.master_kill_switch
          ? "MASTER KILL SWITCH ACTIVE — All agents halted (403)"
          : "Firewall restored — Accepting guarded traffic"
      );
    } catch (err) {
      setMasterKill(prev);
      showToast("crimson", err instanceof Error ? err.message : "Toggle failed.");
    } finally {
      setTogglingMaster(false);
    }
  }

  async function toggleAgentKill(agentId: string, next: boolean) {
    setAgents((prev) => prev.map((a) => (a.id === agentId ? { ...a, kill_switch: next } : a)));
    try {
      const res = await fetch(`/api/agents/${agentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kill_switch: next }),
      });
      if (!res.ok) throw new Error("Update failed");
      showToast(next ? "crimson" : "mint", next ? "Agent frozen (403)" : "Agent resumed");
    } catch {
      setAgents((prev) => prev.map((a) => (a.id === agentId ? { ...a, kill_switch: !next } : a)));
      showToast("crimson", "Could not update agent kill switch.");
    }
  }

  async function resetAgentSpend(agentId: string) {
    try {
      const res = await fetch(`/api/agents/${agentId}/reset-spend`, { method: "POST" });
      if (!res.ok) throw new Error("Reset failed");
      setAgents((prev) =>
        prev.map((a) =>
          a.id === agentId
            ? {
                ...a,
                today_spend_usd: 0,
                hourly_spend_usd: 0,
                today_requests: 0,
                today_blocked: 0,
                today_tokens: 0,
              }
            : a
        )
      );
      showToast("mint", "Daily/hourly spend and rate-limit windows reset.");
    } catch {
      showToast("crimson", "Could not reset spend counter.");
    }
  }

  async function applyPolicyToAgent(agentId: string, bp: PolicyBlueprint | PolicyTemplate) {
    const res = await fetch(`/api/agents/${agentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        max_rpm: bp.max_rpm,
        hourly_budget_usd: Number(bp.hourly_budget_usd),
        daily_budget_usd: Number(bp.daily_budget_usd),
        blocked_tools: bp.blocked_tools,
        allow_tools: bp.allow_tools,
        pii_redaction: bp.pii_redaction,
        prompt_injection_guard: bp.prompt_injection_guard,
        max_tokens_per_request: bp.max_tokens_per_request,
        congestion_mode: bp.congestion_mode,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast("crimson", data.error ?? "Could not apply blueprint.");
      return;
    }
    setAgents((prev) =>
      prev.map((a) =>
        a.id === agentId
          ? {
              ...a,
              ...data.agent,
              daily_budget_usd: Number(data.agent.daily_budget_usd),
              hourly_budget_usd: Number(data.agent.hourly_budget_usd ?? 2),
            }
          : a
      )
    );
    showToast("mint", `Applied "${bp.name}" blueprint!`);
  }

  async function handleSignOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const totalRequests = logs.length;
  const blockedCount = logs.filter(
    (l) => l.status === "BLOCKED" || l.status === "HELD_FOR_APPROVAL"
  ).length;
  const totalSpendUsd = logs.reduce((sum, l) => sum + Number(l.estimated_cost_usd ?? 0), 0);
  const totalSavedUsd = agents.reduce((sum, a) => sum + Number(a.estimated_saved_usd ?? 0), 0);
  const activeAgents = agents.filter((a) => !a.kill_switch).length;
  const pendingApprovalCount = approvals.filter((a) => a.status === "PENDING").length;

  async function cloneAgent(agentId: string) {
    const res = await fetch(`/api/agents/${agentId}/clone`, { method: "POST" });
    const data = await res.json();
    if (!res.ok || !data.agent) {
      showToast("crimson", data.error ?? "Clone failed.");
      return;
    }
    const cloned: AgentWithSpend = {
      ...data.agent,
      daily_budget_usd: Number(data.agent.daily_budget_usd),
      hourly_budget_usd: Number(data.agent.hourly_budget_usd ?? 2),
      estimated_saved_usd: Number(data.agent.estimated_saved_usd ?? 0),
      saved_cache_hits: Number(data.agent.saved_cache_hits ?? 0),
      today_spend_usd: 0,
      today_requests: 0,
      today_blocked: 0,
      today_tokens: 0,
      hourly_spend_usd: 0,
    };
    setAgents((prev) => [cloned, ...prev]);
    showToast("mint", `Cloned "${cloned.name}".`);
  }

  const filteredCmds = QUICK_COMMANDS.filter(
    (c) =>
      !cmdQuery.trim() ||
      c.label.toLowerCase().includes(cmdQuery.toLowerCase()) ||
      c.desc.toLowerCase().includes(cmdQuery.toLowerCase())
  );

  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink cyber-grid">
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-xl safe-top transition-colors ${
          masterKill ? "bg-crimson/12 border-crimson/50" : "bg-canvas/90 border-line"
        }`}
      >
        <div className="mx-auto max-w-7xl safe-x pb-3 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <AgentGateLogo size={34} danger={masterKill} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-black tracking-tight text-ink text-lg">
                  Agent<span className={masterKill ? "text-crimson" : "text-brand"}>Gate</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider whitespace-nowrap ${
                    masterKill
                      ? "border-crimson/50 bg-crimson/15 text-crimson"
                      : "border-brand/45 bg-brand/12 text-brand"
                  }`}
                >
                  <span className="relative flex h-2 w-2">
                    <span className={`beacon-ring absolute inline-flex h-full w-full rounded-full ${masterKill ? "bg-crimson" : "bg-brand"}`} />
                    <span className={`relative inline-flex h-2 w-2 rounded-full ${masterKill ? "bg-crimson" : "bg-brand"}`} />
                  </span>
                  {masterKill ? "Kill Active" : "AgentGate Active"}
                </span>
              </div>
              <p className="text-[11px] font-mono text-ink-subtle truncate max-w-[160px] sm:max-w-xs">
                {userEmail}
              </p>
            </div>
          </div>

          <div className="hidden lg:flex items-center gap-1 text-xs font-semibold">
            {[
              { href: "/agents", label: "Agents" },
              { href: "/security", label: "Guardrails" },
              { href: "/approvals", label: pendingApprovalCount > 0 ? `Approvals (${pendingApprovalCount})` : "Approvals" },
              { href: "/ledger", label: "Ledger" },
              { href: "/tools", label: "Tools" },
              { href: "/docs", label: "Docs" },
            ].map((l) => (
              <Link key={l.href} href={l.href} className="rounded-lg px-2.5 py-1.5 text-ink-muted hover:text-brand hover:bg-surface transition">
                {l.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Quick Jump (Ctrl+K)"
              className="hidden md:inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface hover:border-brand/60 px-2.5 text-xs font-semibold text-ink-muted cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-brand" />
              <kbd className="rounded bg-subtle border border-line px-1.5 py-0.5 font-mono text-[10px] text-ink-subtle">
                ⌘K
              </kbd>
            </button>
            <div
              className={`inline-flex items-center gap-1.5 sm:gap-2 rounded-2xl border pl-2.5 pr-1.5 py-0.5 transition ${
                masterKill
                  ? "border-crimson/60 bg-crimson/15 shadow-[0_6px_18px_-6px_rgba(239,68,68,0.4)]"
                  : "border-line bg-surface"
              }`}
            >
              <div className="flex items-center gap-1">
                {togglingMaster ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-crimson" />
                ) : (
                  <OctagonAlert className={`w-3.5 h-3.5 ${masterKill ? "text-crimson" : "text-ink-subtle"}`} />
                )}
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-ink hidden sm:inline">
                  Master Kill
                </span>
              </div>
              <TactileSwitch
                id="master-kill-switch"
                checked={masterKill}
                disabled={togglingMaster}
                label="Master Kill Switch for all agents"
                onChange={toggleMasterKill}
              />
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface hover:border-crimson/50 text-ink-muted hover:text-crimson transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl safe-x py-6 space-y-6 pb-24 lg:pb-10">
        {toast && (
          <div
            role="status"
            className={`fixed bottom-20 lg:bottom-5 right-5 left-5 sm:left-auto z-50 rounded-2xl border px-4 py-3 text-sm font-bold shadow-xl flex items-center gap-2.5 ${
              toast.kind === "crimson"
                ? "border-crimson/50 bg-surface text-crimson"
                : "border-mint/50 bg-surface text-mint"
            }`}
          >
            {toast.kind === "crimson" ? (
              <ShieldAlert className="w-4 h-4 shrink-0" />
            ) : (
              <ShieldCheck className="w-4 h-4 shrink-0" />
            )}
            <span>{toast.msg}</span>
          </div>
        )}

        {cmdOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-start justify-center pt-20 px-4"
            onClick={() => setCmdOpen(false)}
          >
            <div
              className="w-full max-w-lg rounded-3xl border border-brand/50 bg-surface shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2 border-b border-line px-4 py-3">
                <Search className="w-4 h-4 text-brand" />
                <input
                  autoFocus
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="Jump to Connectors, Compare Lab, Code Review, Kill Switch…"
                  className="flex-1 text-sm text-ink placeholder:text-ink-subtle focus:outline-none bg-transparent"
                />
                <button
                  type="button"
                  onClick={() => setCmdOpen(false)}
                  className="text-ink-subtle hover:text-ink cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto p-2 space-y-1">
                {filteredCmds.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setCmdOpen(false);
                      setCmdQuery("");
                      if (c.id === "guide") router.push("/guide");
                      else if (c.id === "ext") {
                        const a = document.createElement("a");
                        a.href = "/agentwall-chrome-extension.zip";
                        a.download = "agentwall-chrome-extension.zip";
                        a.click();
                      } else setTab(c.id);
                    }}
                    className="w-full text-left rounded-xl px-3 py-2.5 hover:bg-brand/12 transition cursor-pointer"
                  >
                    <div className="text-xs font-extrabold text-ink">{c.label}</div>
                    <div className="text-[11px] text-ink-muted">{c.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {masterKill && (
          <div role="alert" className="glass-card-crimson rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <OctagonAlert className="w-5 h-5 text-crimson shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-black text-crimson uppercase tracking-wider font-mono">
                  All AI Agents Frozen (HTTP 403)
                </h2>
                <p className="text-xs text-ink-muted mt-0.5">
                  Antigravity MCP, Claude Code, OpenCode, OpenAI, Gemini &amp; REST Guard calls are halted before execution.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleMasterKill(false)}
              className="shrink-0 rounded-xl bg-mint hover:brightness-110 px-4 py-2 text-xs font-bold text-[#0B0D12] cursor-pointer"
            >
              Restore Firewall
            </button>
          </div>
        )}

        <KpiGrid
          totalRequests={totalRequests}
          blockedCount={blockedCount}
          totalSpendUsd={totalSpendUsd}
          totalSavedUsd={totalSavedUsd}
          activeAgents={activeAgents}
          totalAgents={agents.length}
          masterKillActive={masterKill}
        />

        {/* Scrollable Single-Row 10-Tab Bar */}
        <div role="tablist" aria-label="AgentGate dashboard sections" className="flex items-center gap-0.5 sm:gap-1 border-b border-line overflow-x-auto ag-tablist">
          {(
            [
              { id: "agents", shortLabel: `Agents (${agents.length})`, label: `Agents (${agents.length})`, icon: Cpu },
              { id: "connect", shortLabel: "Connect", label: "Connect MCP", icon: Plug },
              { id: "compare", shortLabel: "Compare", label: "Without vs With", icon: GitCompareArrows },
              { id: "pilot", shortLabel: "Pilot", label: "Context Pilot", icon: Sparkles },
              { id: "review", shortLabel: "Review", label: "Code & Env", icon: FileCode2 },
              { id: "analytics", shortLabel: "Stats", label: "Analytics", icon: BarChart3 },
              {
                id: "approvals",
                shortLabel: pendingApprovalCount > 0 ? `Held (${pendingApprovalCount})` : "Queue",
                label: pendingApprovalCount > 0 ? `Approvals (${pendingApprovalCount})` : "Approvals",
                icon: ShieldAlert,
                alert: pendingApprovalCount > 0,
              },
              { id: "ledger", shortLabel: "Ledger", label: "Ledger", icon: Activity },
              { id: "alerts", shortLabel: "Alerts", label: "Policies", icon: Bell },
              { id: "tester", shortLabel: "Test", label: "Test", icon: FlaskConical },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`ag-tab inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2.5 sm:py-3 text-xs sm:text-sm font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                "alert" in item && item.alert ? "ag-tab-crimson text-crimson" : ""
              } ${tab === item.id ? "text-brand" : "text-ink-muted hover:text-brand"}`}
            >
              <item.icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${tab === item.id ? "text-brand" : ""}`} />
              <span className="sm:hidden">{item.shortLabel}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          ))}
        </div>

        {tab === "agents" && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-extrabold text-ink">Universal Protected Agents</h1>
                <p className="text-xs sm:text-sm text-ink-muted">
                  14 LLM providers, Claude Code, OpenCode, native Gemini proxy &amp; Antigravity MCP firewall.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <ThemeToggle />
                <button
                  type="button"
                  onClick={() => {
                    setEditingAgent(null);
                    setAgentModalOpen(true);
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-xl btn-orange px-4 py-2.5 text-sm font-bold cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  New Agent
                </button>
              </div>
            </div>

            {origin && (
              <div className="glass-card-orange rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-brand">
                    Universal Proxy &amp; MCP Endpoints
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono font-semibold">
                    <code className="text-ink break-all">{`${origin}/api/v1`}</code>
                    <code className="text-brand break-all">{`${origin}/api/v1/mcp`}</code>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setTab("connect")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-brand/50 bg-surface px-3 py-2 text-xs font-bold text-brand cursor-pointer"
                  >
                    <Plug className="w-3.5 h-3.5" />
                    Connect Configs
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(`${origin}/api/v1`);
                        setCopiedBaseUrl(true);
                        setTimeout(() => setCopiedBaseUrl(false), 1800);
                      } catch {
                        // Safe no-op
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl btn-orange px-3.5 py-2 text-xs font-bold cursor-pointer"
                  >
                    {copiedBaseUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedBaseUrl ? "Copied!" : "Copy URL"}
                  </button>
                </div>
              </div>
            )}

            {agents.length === 0 ? (
              <div className="glass-card-strong rounded-3xl p-8 sm:p-10 text-center space-y-4">
                <div className="flex justify-center">
                  <AgentGateLogo size={54} />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-lg font-extrabold text-ink">No agents protected yet</h2>
                  <p className="text-sm text-ink-muted max-w-md mx-auto">
                    Create an agent for OpenAI, Groq, OpenRouter, DeepSeek, Antigravity MCP, or Claude Code — or try <strong>Compare Lab</strong> &amp; <strong>Context Pilot</strong> right now at $0.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAgent(null);
                      setAgentModalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl btn-orange px-5 py-3 text-sm font-bold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Create First Agent
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("compare")}
                    className="inline-flex items-center gap-2 rounded-xl border border-brand/40 bg-brand/12 hover:bg-brand/20 px-5 py-3 text-sm font-bold text-brand cursor-pointer"
                  >
                    <GitCompareArrows className="w-4 h-4" />
                    Without vs. With Lab
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {agents.map((agent) => (
                  <AgentCard
                    key={agent.id}
                    agent={agent}
                    masterKillActive={masterKill}
                    onToggleKillSwitch={toggleAgentKill}
                    onSnippetClick={(a) => setSnippetAgent(a)}
                    onEditClick={(a) => {
                      setEditingAgent(a);
                      setAgentModalOpen(true);
                    }}
                    onDeleteClick={(a) => setDeletingAgent(a)}
                    onResetSpend={resetAgentSpend}
                    onCloneClick={cloneAgent}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {tab === "connect" && (
          <ConnectorsHubPanel agents={agents} origin={origin} onNotify={showToast} />
        )}

        {tab === "compare" && (
          <CompareLabPanel
            agents={agents}
            onAfterLiveCheck={() => {
              void refreshAll();
            }}
          />
        )}

        {tab === "pilot" && (
          <ContextPilotPanel
            initialProfile={initialContextProfile}
            initialHistory={initialPromptHistory}
            initialGoals={initialGoals}
            onNotify={showToast}
          />
        )}

        {tab === "review" && (
          <CodeReviewPanel initialReviews={initialCodeReviews} onNotify={showToast} />
        )}

        {tab === "analytics" && <AnalyticsPanel agents={agents} logs={logs} />}

        {tab === "approvals" && (
          <ApprovalsQueue
            approvals={approvals}
            onDecision={(updated) => {
              setApprovals((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
              showToast(
                updated.status === "APPROVED" ? "mint" : "crimson",
                `Marked ${updated.tool_name ?? updated.matched_rule} as ${updated.status}.`
              );
            }}
          />
        )}

        {tab === "ledger" && (
          <LedgerTable
            logs={logs}
            refreshing={refreshing}
            onRefresh={refreshAll}
            onNotify={showToast}
          />
        )}

        {tab === "alerts" && (
          <PoliciesAlertsPanel
            agents={agents}
            webhooks={webhooks}
            policies={policies}
            auditEvents={auditEvents}
            onWebhooksChange={setWebhooks}
            onPoliciesChange={setPolicies}
            onApplyPolicyToAgent={applyPolicyToAgent}
            onNotify={showToast}
          />
        )}

        {tab === "tester" && (
          <FirewallTester
            agents={agents}
            masterKillActive={masterKill}
            onToggleMasterKill={toggleMasterKill}
            onResetAgentSpend={resetAgentSpend}
            onCreateAgentClick={() => {
              setEditingAgent(null);
              setAgentModalOpen(true);
            }}
            onAfterTest={() => {
              void refreshAll();
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Nav Bar */}
      <nav
        aria-label="Mobile quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-line bg-surface/95 backdrop-blur-xl px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] grid grid-cols-5 gap-0.5 text-[10px] font-bold"
      >
        <Link href="/dashboard" className="flex flex-col items-center justify-center rounded-xl py-1.5 text-brand bg-brand/10">
          <Activity className="w-4 h-4 mb-0.5" />
          <span>Home</span>
        </Link>
        <Link href="/agents" className="flex flex-col items-center justify-center rounded-xl py-1.5 text-ink-muted">
          <Cpu className="w-4 h-4 mb-0.5" />
          <span>Agents</span>
        </Link>
        <Link href="/security" className="flex flex-col items-center justify-center rounded-xl py-1.5 text-ink-muted">
          <ShieldCheck className="w-4 h-4 mb-0.5" />
          <span>Shields</span>
        </Link>
        <Link href="/approvals" className="relative flex flex-col items-center justify-center rounded-xl py-1.5 text-ink-muted">
          <ShieldAlert className="w-4 h-4 mb-0.5" />
          <span>Queue</span>
          {pendingApprovalCount > 0 && (
            <span className="absolute top-0.5 right-2 w-4 h-4 rounded-full bg-crimson text-white text-[9px] font-mono flex items-center justify-center">
              {pendingApprovalCount}
            </span>
          )}
        </Link>
        <Link href="/ledger" className="flex flex-col items-center justify-center rounded-xl py-1.5 text-ink-muted">
          <BarChart3 className="w-4 h-4 mb-0.5" />
          <span>Ledger</span>
        </Link>
      </nav>

      <AgentModal
        key={agentModalOpen ? (editingAgent?.id ?? "new-agent") : "closed"}
        open={agentModalOpen}
        editingAgent={editingAgent}
        customPolicies={policies}
        onClose={() => {
          setAgentModalOpen(false);
          setEditingAgent(null);
        }}
        onSaved={(saved, isEdit) => {
          setAgents((prev) =>
            isEdit ? prev.map((a) => (a.id === saved.id ? saved : a)) : [saved, ...prev]
          );
          showToast("mint", isEdit ? `Updated ${saved.name}` : `Created ${saved.name}`);
          if (!isEdit) setSnippetAgent(saved);
        }}
      />

      <SnippetModal
        agent={snippetAgent}
        origin={origin}
        onClose={() => setSnippetAgent(null)}
        onKeyRotated={(agentId, newKey) => {
          setAgents((prev) => prev.map((a) => (a.id === agentId ? { ...a, agent_key: newKey } : a)));
          setSnippetAgent((curr) =>
            curr && curr.id === agentId ? { ...curr, agent_key: newKey } : curr
          );
          showToast("mint", "Rotated agent ID. Update your app header.");
        }}
      />

      <DeleteAgentDialog
        key={deletingAgent?.id ?? "none"}
        agent={deletingAgent}
        onClose={() => setDeletingAgent(null)}
        onDeleted={(agentId) => {
          setAgents((prev) => prev.filter((a) => a.id !== agentId));
          setLogs((prev) => prev.filter((l) => l.agent_id !== agentId));
          setApprovals((prev) => prev.filter((p) => p.agent_id !== agentId));
          showToast("crimson", "Agent permanently deleted.");
        }}
      />
    </div>
  );
}
