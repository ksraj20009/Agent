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
  BookOpen,
  Download,
} from "lucide-react";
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
import { TactileSwitch } from "@/components/tactile-switch";

type DashTab =
  | "agents"
  | "pilot"
  | "review"
  | "analytics"
  | "approvals"
  | "ledger"
  | "alerts"
  | "tester";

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

  useEffect(() => {
    document.body.classList.toggle("kill-active", masterKill);
    return () => {
      document.body.classList.remove("kill-active");
    };
  }, [masterKill]);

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
      .channel("agentgate-v2-live")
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
  const activeAgents = agents.filter((a) => !a.kill_switch).length;
  const pendingApprovalCount = approvals.filter((a) => a.status === "PENDING").length;

  return (
    <div className="min-h-dvh flex flex-col cyber-grid">
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-xl safe-top transition-colors ${
          masterKill ? "bg-[#220718]/90 border-crimson/55" : "bg-[#0A0F2C]/85 border-white/10"
        }`}
      >
        <div className="mx-auto max-w-6xl safe-x pb-3 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <AgentGateLogo size={32} danger={masterKill} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-tight text-white text-lg">
                  Agent<span className={masterKill ? "text-crimson" : "text-mint"}>Wall</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider whitespace-nowrap ${
                    masterKill
                      ? "border-crimson/60 bg-crimson/20 text-crimson"
                      : "border-mint/40 bg-mint/10 text-mint"
                  }`}
                >
                  <span className="relative flex h-2 w-2">
                    <span className={`beacon-ring absolute inline-flex h-full w-full rounded-full ${masterKill ? "bg-crimson" : "bg-mint"}`} />
                    <span className={`relative inline-flex h-2 w-2 rounded-full ${masterKill ? "bg-crimson" : "bg-mint"}`} />
                  </span>
                  {masterKill ? "Kill-Switch" : "v3 Live"}
                </span>
              </div>
              <p className="text-[11px] font-mono text-ink-subtle truncate max-w-[160px] sm:max-w-xs">
                {userEmail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              href="/guide"
              title="User Guide & Demo Video"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-2.5 sm:px-3 text-xs font-semibold text-ink hover:text-white transition whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 text-mint shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Guide</span>
            </Link>
            <a
              href="/agentwall-chrome-extension.zip"
              download
              title="Download ToS-Safe Chrome Extension (MV3)"
              className="hidden sm:inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-mint/35 bg-mint/10 hover:bg-mint/20 px-3 text-xs font-semibold text-mint transition whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Extension
            </a>
            <div
              className={`inline-flex items-center gap-1.5 sm:gap-2 rounded-2xl border pl-2.5 sm:pl-3 pr-1.5 py-0.5 transition ${
                masterKill
                  ? "border-crimson/70 bg-crimson/20 shadow-[0_0_24px_rgba(255,59,92,0.35)]"
                  : "border-white/15 bg-white/[0.04]"
              }`}
            >
              <div className="flex items-center gap-1.5">
                {togglingMaster ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-crimson" />
                ) : (
                  <OctagonAlert className={`w-3.5 h-3.5 ${masterKill ? "text-crimson" : "text-ink-muted"}`} />
                )}
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-white hidden md:inline">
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
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-ink-muted hover:text-white transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl safe-x py-6 space-y-6 safe-bottom">
        {toast && (
          <div
            role="status"
            className={`fixed bottom-5 right-5 left-5 sm:left-auto z-50 rounded-2xl border px-4 py-3 text-sm font-semibold shadow-2xl backdrop-blur-xl flex items-center gap-2.5 ${
              toast.kind === "crimson"
                ? "border-crimson/65 bg-[#2a0b1d]/95 text-[#ffd4dc]"
                : "border-mint/55 bg-[#072621]/95 text-[#ccffef]"
            }`}
          >
            {toast.kind === "crimson" ? (
              <ShieldAlert className="w-4 h-4 text-crimson shrink-0" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-mint shrink-0" />
            )}
            <span>{toast.msg}</span>
          </div>
        )}

        {masterKill && (
          <div role="alert" className="glass-card-crimson rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <OctagonAlert className="w-5 h-5 text-crimson shrink-0 mt-0.5" />
              <div>
                <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                  All AI Agents Frozen (HTTP 403)
                </h2>
                <p className="text-xs text-[#ffd4dc] mt-0.5">
                  OpenAI, Anthropic, Gemini, MCP, and REST Guard calls are halted before execution.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleMasterKill(false)}
              className="shrink-0 rounded-xl bg-mint hover:bg-[#33ffc2] px-4 py-2 text-xs font-bold text-[#0A0F2C] cursor-pointer"
            >
              Restore Firewall
            </button>
          </div>
        )}

        <KpiGrid
          totalRequests={totalRequests}
          blockedCount={blockedCount}
          totalSpendUsd={totalSpendUsd}
          activeAgents={activeAgents}
          totalAgents={agents.length}
          masterKillActive={masterKill}
        />

        {/* Scrollable Single-Row 8-Tab Bar */}
        <div role="tablist" aria-label="AgentWall dashboard sections" className="flex items-center gap-0.5 sm:gap-1 border-b border-white/10 overflow-x-auto ag-tablist">
          {(
            [
              { id: "agents", shortLabel: `Agents (${agents.length})`, label: `Agents (${agents.length})`, icon: Cpu },
              { id: "pilot", shortLabel: "Pilot", label: "Context Pilot", icon: Sparkles },
              { id: "review", shortLabel: "Review", label: "Code Review", icon: FileCode2 },
              { id: "analytics", shortLabel: "Stats", label: "Analytics", icon: BarChart3 },
              {
                id: "approvals",
                shortLabel: pendingApprovalCount > 0 ? `Held (${pendingApprovalCount})` : "Queue",
                label: pendingApprovalCount > 0 ? `Approvals (${pendingApprovalCount})` : "Approvals",
                icon: ShieldAlert,
                alert: pendingApprovalCount > 0,
              },
              { id: "ledger", shortLabel: "Ledger", label: "Action Ledger", icon: Activity },
              { id: "alerts", shortLabel: "Alerts", label: "Policies & Alerts", icon: Bell },
              { id: "tester", shortLabel: "Test", label: "Test Firewall", icon: FlaskConical },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`ag-tab inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                "alert" in item && item.alert ? "ag-tab-crimson text-amber" : ""
              } ${tab === item.id ? "text-white" : "text-ink-muted hover:text-white"}`}
            >
              <item.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="sm:hidden">{item.shortLabel}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          ))}
        </div>

        {tab === "agents" && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-white">Universal Protected Agents</h1>
                <p className="text-xs sm:text-sm text-ink-muted">
                  14 LLM providers, native Claude &amp; Gemini proxies, Responses API, and Antigravity MCP firewall.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingAgent(null);
                  setAgentModalOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet hover:bg-violet-hover px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(123,47,255,0.45)] cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                New Agent
              </button>
            </div>

            {origin && (
              <div className="glass-card rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-ink-subtle">
                    Universal Proxy &amp; MCP Endpoints
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono">
                    <code className="text-mint break-all">{`${origin}/api/v1`}</code>
                    <code className="text-[#c4b5fd] break-all">{`${origin}/api/v1/mcp`}</code>
                  </div>
                </div>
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
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-mint/40 bg-mint/10 hover:bg-mint/20 px-3.5 py-2 text-xs font-semibold text-mint cursor-pointer shrink-0 self-start sm:self-center"
                >
                  {copiedBaseUrl ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedBaseUrl ? "Copied URL" : "Copy Base URL"}
                </button>
              </div>
            )}

            {agents.length === 0 ? (
              <div className="glass-card rounded-3xl p-8 sm:p-10 text-center space-y-4">
                <AgentGateLogo size={52} />
                <div className="space-y-1.5">
                  <h2 className="text-lg font-bold text-white">No agents protected yet</h2>
                  <p className="text-sm text-ink-muted max-w-md mx-auto">
                    Create your first agent profile to get drop-in snippets for Antigravity MCP, OpenAI, Anthropic, Gemini, and LangGraph — or switch to <strong>Context Pilot</strong> to use ChatGPT, Claude, Gemini &amp; Perplexity with $0 API keys.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAgent(null);
                      setAgentModalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-violet hover:bg-violet-hover px-5 py-3 text-sm font-semibold text-white cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Create First Agent
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("pilot")}
                    className="inline-flex items-center gap-2 rounded-xl border border-mint/40 bg-mint/10 hover:bg-mint/20 px-5 py-3 text-sm font-semibold text-mint cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    Open Context Pilot ($0)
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
                  />
                ))}
              </div>
            )}
          </section>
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
          <CodeReviewPanel
            initialReviews={initialCodeReviews}
            onNotify={showToast}
          />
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

        {tab === "ledger" && <LedgerTable logs={logs} refreshing={refreshing} onRefresh={refreshAll} />}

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
