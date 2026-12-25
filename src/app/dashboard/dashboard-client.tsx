"use client";

import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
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
import { AppShell } from "@/components/app-shell";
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
import { OverviewInsights } from "@/components/overview-insights";
import { TactileSwitch } from "@/components/tactile-switch";

type MainView = "overview" | "connect" | "lab" | "analytics" | "policies" | "approvals" | "ledger";
type LabMode = "compare" | "tester" | "pilot" | "review";

const QUICK_COMMANDS: Array<{ id: MainView | LabMode | "guide" | "ext"; label: string; desc: string }> = [
  { id: "overview", label: "Overview & Agents", desc: "KPIs, endpoints, and protected agent fleet" },
  { id: "connect", label: "Connect MCP & SDKs", desc: "Antigravity, Claude Code, OpenCode, Cursor configs" },
  { id: "compare", label: "Compare Lab", desc: "Test without vs. with KillLatch side-by-side" },
  { id: "tester", label: "Firewall Tester", desc: "Simulate loops, refund holds, and kill switch" },
  { id: "pilot", label: "Context Pilot", desc: "Templates, Context Vault, PII scrub & memory" },
  { id: "review", label: "Code & Env Scan", desc: "Code scan & .env leak detection" },
  { id: "analytics", label: "Analytics", desc: "Spend, tokens, and blocked call trends" },
  { id: "approvals", label: "Approvals Queue", desc: "Approve or reject held tool calls" },
  { id: "ledger", label: "Action Ledger", desc: "Real-time request log & exports" },
  { id: "policies", label: "Policies & Alerts", desc: "Webhooks, blueprints, and audit events" },
  { id: "guide", label: "Guide & Demo Video", desc: "Video walkthrough & deployment steps" },
  { id: "ext", label: "Download Chrome Extension", desc: "MV3 extension (.zip) for web LLMs" },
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

  const [view, setView] = useState<MainView>("overview");
  const [labMode, setLabMode] = useState<LabMode>("compare");
  const [masterKill, setMasterKill] = useState(initialMasterKill);
  const [togglingMaster, setTogglingMaster] = useState(false);

  const [agents, setAgents] = useState<AgentWithSpend[]>(initialAgents);
  const [logs, setLogs] = useState<RequestLog[]>(initialLogs);
  const [approvals, setApprovals] = useState<PendingApproval[]>(initialApprovals);
  const [webhooks, setWebhooks] = useState<AlertWebhook[]>(initialWebhooks);
  const [policies, setPolicies] = useState<PolicyTemplate[]>(initialPolicies);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>(initialAuditEvents);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<"api" | "mcp" | null>(null);
  const [toast, setToast] = useState<{ kind: "mint" | "crimson"; msg: string } | null>(null);

  const [agentModalOpen, setAgentModalOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AgentWithSpend | null>(null);
  const [snippetAgent, setSnippetAgent] = useState<AgentWithSpend | null>(null);
  const [deletingAgent, setDeletingAgent] = useState<AgentWithSpend | null>(null);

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
      .channel("killlatch-live")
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
      if (!res.ok) throw new Error(data.error ?? "Failed to toggle master kill switch.");
      setMasterKill(Boolean(data.master_kill_switch));
      showToast(
        data.master_kill_switch ? "crimson" : "mint",
        data.master_kill_switch
          ? "Master kill switch enabled — all agents halted (403)."
          : "Firewall restored — accepting guarded traffic."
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
      showToast(next ? "crimson" : "mint", next ? "Agent paused (403)." : "Agent resumed.");
    } catch {
      setAgents((prev) => prev.map((a) => (a.id === agentId ? { ...a, kill_switch: !next } : a)));
      showToast("crimson", "Could not update agent kill switch.");
    }
  }

  async function toggleAgentShield(agentId: string, field: keyof Agent, next: boolean) {
    const prevAgent = agents.find((a) => a.id === agentId);
    const prevVal = prevAgent ? prevAgent[field] : undefined;
    setAgents((prev) => prev.map((a) => (a.id === agentId ? { ...a, [field]: next } : a)));
    try {
      const res = await fetch(`/api/agents/${agentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: next }),
      });
      if (!res.ok) throw new Error("Update failed");
      showToast("mint", `Updated ${String(field).replaceAll("_", " ")} (${next ? "ON" : "OFF"}).`);
    } catch {
      setAgents((prev) =>
        prev.map((a) => (a.id === agentId ? { ...a, [field]: prevVal } : a))
      );
      showToast("crimson", "Could not update shield toggle.");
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
      showToast("mint", "Spend and rate-limit counters reset.");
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
    showToast("mint", `Applied "${bp.name}" blueprint.`);
  }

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

  async function copyEndpoint(kind: "api" | "mcp", url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(kind);
      setTimeout(() => setCopiedUrl((c) => (c === kind ? null : c)), 1600);
    } catch {
      // safe no-op
    }
  }

  const totalRequests = logs.length;
  const blockedCount = logs.filter(
    (l) => l.status === "BLOCKED" || l.status === "HELD_FOR_APPROVAL"
  ).length;
  const totalSpendUsd = logs.reduce((sum, l) => sum + Number(l.estimated_cost_usd ?? 0), 0);
  const totalSavedUsd = agents.reduce((sum, a) => sum + Number(a.estimated_saved_usd ?? 0), 0);
  const activeAgents = agents.filter((a) => !a.kill_switch).length;
  const pendingApprovalCount = approvals.filter((a) => a.status === "PENDING").length;

  const filteredCmds = QUICK_COMMANDS.filter(
    (c) =>
      !cmdQuery.trim() ||
      c.label.toLowerCase().includes(cmdQuery.toLowerCase()) ||
      c.desc.toLowerCase().includes(cmdQuery.toLowerCase())
  );

  const primaryTabs: Array<{
    id: MainView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: "overview", label: "Agents", icon: Cpu, badge: agents.length },
    { id: "connect", label: "Connect", icon: Plug },
    { id: "lab", label: "Lab & Tools", icon: FlaskConical },
    { id: "analytics", label: "Analytics", icon: BarChart3 },
    { id: "policies", label: "Policies", icon: Bell },
  ];

  const labTabs: Array<{
    id: LabMode;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "compare", label: "Compare", icon: GitCompareArrows },
    { id: "tester", label: "Firewall test", icon: FlaskConical },
    { id: "pilot", label: "Context pilot", icon: Sparkles },
    { id: "review", label: "Code & env scan", icon: FileCode2 },
  ];

  return (
    <AppShell
      userEmail={userEmail}
      masterKillActive={masterKill}
      pendingCount={pendingApprovalCount}
      title="Overview"
      subtitle="Runtime firewall, spend caps, and live fleet controls"
      hideStatusPill
      headerRight={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            aria-label="Quick jump (Ctrl+K)"
            className="hidden md:inline-flex items-center gap-2 rounded-lg border border-line bg-surface hover:bg-subtle px-2.5 py-1.5 text-xs text-ink-muted transition cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Jump</span>
            <kbd className="rounded bg-subtle border border-line px-1 py-0.5 font-mono text-[10px] text-ink-subtle leading-none">
              ⌘K
            </kbd>
          </button>

          <div
            className={`inline-flex items-center gap-1.5 rounded-lg border pl-2.5 pr-1 py-0.5 transition ${
              masterKill
                ? "border-crimson/45 bg-crimson/12"
                : "border-line bg-surface"
            }`}
          >
            <div className="flex items-center gap-1.5">
              {togglingMaster ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-crimson" aria-hidden="true" />
              ) : (
                <OctagonAlert
                  className={`w-3.5 h-3.5 ${masterKill ? "text-crimson" : "text-ink-subtle"}`}
                  aria-hidden="true"
                />
              )}
              <span className="hidden sm:inline text-xs font-medium text-ink whitespace-nowrap">
                {masterKill ? "Halted" : "Kill switch"}
              </span>
            </div>
            <TactileSwitch
              id="master-kill-switch"
              checked={masterKill}
              disabled={togglingMaster}
              label="Master kill switch for all agents"
              onChange={toggleMasterKill}
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setEditingAgent(null);
              setAgentModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg btn-orange px-3 py-1.5 text-xs font-medium cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">New agent</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Toast notification */}
        {toast && (
          <div
            role="status"
            className={`fixed bottom-20 lg:bottom-6 right-5 left-5 sm:left-auto z-50 rounded-xl border px-4 py-3 text-xs font-medium shadow-lg flex items-center gap-2 ${
              toast.kind === "crimson"
                ? "border-crimson/40 bg-surface text-crimson"
                : "border-mint/40 bg-surface text-mint"
            }`}
          >
            {toast.kind === "crimson" ? (
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* Command Palette */}
        {cmdOpen && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center pt-20 px-4"
            onClick={() => setCmdOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Quick jump"
              className="w-full max-w-lg rounded-2xl border border-line bg-surface shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
                <Search className="w-4 h-4 text-ink-subtle shrink-0" aria-hidden="true" />
                <input
                  autoFocus
                  value={cmdQuery}
                  onChange={(e) => setCmdQuery(e.target.value)}
                  placeholder="Jump to agents, connect, compare lab, ledger…"
                  className="flex-1 text-sm text-ink placeholder:text-ink-subtle focus:outline-none bg-transparent min-h-0"
                />
                <button
                  type="button"
                  onClick={() => setCmdOpen(false)}
                  aria-label="Close quick jump"
                  className="text-ink-subtle hover:text-ink cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="max-h-80 overflow-y-auto p-2 space-y-0.5">
                {filteredCmds.length === 0 ? (
                  <p className="py-6 text-center text-xs text-ink-subtle">No matching sections.</p>
                ) : (
                  filteredCmds.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setCmdOpen(false);
                        setCmdQuery("");
                        if (c.id === "guide") router.push("/guide");
                        else if (c.id === "ext") {
                          const a = document.createElement("a");
                          a.href = "/killlatch-chrome-extension.zip";
                          a.download = "killlatch-chrome-extension.zip";
                          a.click();
                        } else if (c.id === "compare" || c.id === "tester" || c.id === "pilot" || c.id === "review") {
                          setLabMode(c.id);
                          setView("lab");
                        } else {
                          setView(c.id);
                        }
                      }}
                      className="w-full text-left rounded-lg px-3 py-2.5 hover:bg-subtle transition cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-ink">{c.label}</div>
                        <div className="text-xs text-ink-subtle truncate">{c.desc}</div>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* Master Kill Alert Banner */}
        {masterKill && (
          <div
            role="alert"
            className="rounded-xl border border-crimson/40 bg-crimson/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <OctagonAlert className="w-5 h-5 text-crimson shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-0.5">
                <h2 className="text-sm font-semibold text-crimson">
                  All AI agents are frozen (HTTP 403)
                </h2>
                <p className="text-xs text-ink-muted">
                  MCP, OpenAI, Gemini, Anthropic, and guard requests are stopped before execution.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleMasterKill(false)}
              className="shrink-0 rounded-lg border border-line bg-surface hover:bg-subtle px-3.5 py-2 text-xs font-medium text-ink cursor-pointer"
            >
              Restore firewall
            </button>
          </div>
        )}

        {/* KPI Strip */}
        <KpiGrid
          totalRequests={totalRequests}
          blockedCount={blockedCount}
          totalSpendUsd={totalSpendUsd}
          totalSavedUsd={totalSavedUsd}
          activeAgents={activeAgents}
          totalAgents={agents.length}
          masterKillActive={masterKill}
        />

        {/* Calm 5-Tab Workspace Navigation */}
        <div className="flex items-center justify-between gap-3 border-b border-line">
          <div
            role="tablist"
            aria-label="Dashboard sections"
            className="flex items-center gap-1 overflow-x-auto ag-tablist"
          >
            {primaryTabs.map((item) => {
              const Icon = item.icon;
              const selected = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setView(item.id)}
                  className={`ag-tab inline-flex items-center gap-1.5 px-3 py-2.5 text-[13px] font-medium transition cursor-pointer ${
                    selected ? "text-ink" : "text-ink-muted hover:text-ink"
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${selected ? "text-brand" : ""}`} aria-hidden="true" />
                  <span>{item.label}</span>
                  {typeof item.badge === "number" && (
                    <span className="text-[11px] font-mono text-ink-subtle tabular">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="hidden md:flex items-center gap-1 shrink-0 pb-1">
            <button
              type="button"
              onClick={() => setView("approvals")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                view === "approvals"
                  ? "bg-subtle text-ink border border-line"
                  : pendingApprovalCount > 0
                  ? "text-crimson hover:bg-crimson/10"
                  : "text-ink-muted hover:text-ink hover:bg-subtle/60"
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
              Approvals
              {pendingApprovalCount > 0 && (
                <span className="rounded-full bg-crimson/15 px-1.5 text-[10px] font-mono tabular text-crimson">
                  {pendingApprovalCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setView("ledger")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                view === "ledger"
                  ? "bg-subtle text-ink border border-line"
                  : "text-ink-muted hover:text-ink hover:bg-subtle/60"
              }`}
            >
              <Activity className="w-3.5 h-3.5" aria-hidden="true" />
              Ledger
            </button>
          </div>
        </div>

        {/* Overview / Agents */}
        {view === "overview" && (
          <section className="space-y-5">
            {origin && (
              <div className="rounded-xl border border-line bg-surface px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 min-w-0 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-ink-subtle shrink-0">Proxy</span>
                    <code className="font-mono text-ink truncate">{`${origin}/api/v1`}</code>
                    <button
                      type="button"
                      onClick={() => copyEndpoint("api", `${origin}/api/v1`)}
                      aria-label="Copy proxy URL"
                      className="text-ink-subtle hover:text-ink cursor-pointer shrink-0 inline-flex items-center"
                    >
                      {copiedUrl === "api" ? (
                        <Check className="w-3.5 h-3.5 text-mint" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-ink-subtle shrink-0">MCP</span>
                    <code className="font-mono text-ink truncate">{`${origin}/api/v1/mcp`}</code>
                    <button
                      type="button"
                      onClick={() => copyEndpoint("mcp", `${origin}/api/v1/mcp`)}
                      aria-label="Copy MCP URL"
                      className="text-ink-subtle hover:text-ink cursor-pointer shrink-0 inline-flex items-center"
                    >
                      {copiedUrl === "mcp" ? (
                        <Check className="w-3.5 h-3.5 text-mint" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setView("connect")}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-brand hover:text-brand-hover transition cursor-pointer self-start lg:self-auto shrink-0"
                >
                  <Plug className="w-3.5 h-3.5" aria-hidden="true" />
                  Setup guides
                </button>
              </div>
            )}

            <OverviewInsights
              agents={agents}
              logs={logs}
              onToggleShield={toggleAgentShield}
              onOpenLedger={() => setView("ledger")}
            />

            {agents.length === 0 ? (
              <div className="rounded-2xl border border-line bg-surface p-10 sm:p-12 text-center space-y-4">
                <div className="space-y-1.5 max-w-md mx-auto">
                  <h2 className="text-lg font-semibold text-ink">No protected agents yet</h2>
                  <p className="text-sm text-ink-muted">
                    Create your first agent for OpenAI, Groq, OpenRouter, Anthropic, Gemini, or MCP — or test the firewall in Compare Lab.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAgent(null);
                      setAgentModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg btn-orange px-4 py-2 text-sm font-medium cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    Create first agent
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLabMode("compare");
                      setView("lab");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-canvas hover:bg-subtle px-4 py-2 text-sm font-medium text-ink cursor-pointer"
                  >
                    <GitCompareArrows className="w-4 h-4 text-ink-muted" aria-hidden="true" />
                    Open Compare Lab
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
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

        {view === "connect" && (
          <ConnectorsHubPanel agents={agents} origin={origin} onNotify={showToast} />
        )}

        {view === "lab" && (
          <section className="space-y-5">
            <div className="flex items-center gap-1.5 overflow-x-auto ag-tablist pb-1">
              {labTabs.map((t) => {
                const Icon = t.icon;
                const active = labMode === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setLabMode(t.id)}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      active
                        ? "border-brand/50 bg-subtle text-ink"
                        : "border-line bg-surface text-ink-muted hover:text-ink"
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 ${active ? "text-brand" : ""}`} aria-hidden="true" />
                    {t.label}
                  </button>
                );
              })}
            </div>

            {labMode === "compare" && (
              <CompareLabPanel
                agents={agents}
                onAfterLiveCheck={() => {
                  void refreshAll();
                }}
              />
            )}
            {labMode === "tester" && (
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
            {labMode === "pilot" && (
              <ContextPilotPanel
                initialProfile={initialContextProfile}
                initialHistory={initialPromptHistory}
                initialGoals={initialGoals}
                onNotify={showToast}
              />
            )}
            {labMode === "review" && (
              <CodeReviewPanel initialReviews={initialCodeReviews} onNotify={showToast} />
            )}
          </section>
        )}

        {view === "analytics" && <AnalyticsPanel agents={agents} logs={logs} />}

        {view === "policies" && (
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

        {view === "approvals" && (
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

        {view === "ledger" && (
          <LedgerTable
            logs={logs}
            refreshing={refreshing}
            onRefresh={refreshAll}
            onNotify={showToast}
          />
        )}
      </div>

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
    </AppShell>
  );
}
