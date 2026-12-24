"use client";

import { useState, useEffect, useCallback, useSyncExternalStore } from "react";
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
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type {
  Agent,
  AgentDailySpend,
  AgentWithSpend,
  PendingApproval,
  RequestLog,
} from "@/lib/types";
import { AgentGateLogo } from "@/components/logo";
import { KpiGrid } from "@/components/kpi-grid";
import { AgentCard } from "@/components/agent-card";
import { AgentModal } from "@/components/agent-modal";
import { SnippetModal } from "@/components/snippet-modal";
import { DeleteAgentDialog } from "@/components/delete-agent-dialog";
import { ApprovalsQueue } from "@/components/approvals-queue";
import { LedgerTable } from "@/components/ledger-table";
import { FirewallTester } from "@/components/firewall-tester";
import { TactileSwitch } from "@/components/tactile-switch";

type DashTab = "agents" | "approvals" | "ledger" | "tester";

const subscribeNoop = () => () => {};
const getClientOrigin = () => window.location.origin;
const getServerOrigin = () => "";

export function DashboardClient({
  userEmail,
  initialMasterKill,
  initialAgents,
  initialLogs,
  initialApprovals,
}: {
  userEmail: string;
  initialMasterKill: boolean;
  initialAgents: AgentWithSpend[];
  initialLogs: RequestLog[];
  initialApprovals: PendingApproval[];
}) {
  const router = useRouter();
  const origin = useSyncExternalStore(subscribeNoop, getClientOrigin, getServerOrigin);
  const [tab, setTab] = useState<DashTab>("agents");
  const [masterKill, setMasterKill] = useState(initialMasterKill);
  const [togglingMaster, setTogglingMaster] = useState(false);

  const [agents, setAgents] = useState<AgentWithSpend[]>(initialAgents);
  const [logs, setLogs] = useState<RequestLog[]>(initialLogs);
  const [approvals, setApprovals] = useState<PendingApproval[]>(initialApprovals);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedBaseUrl, setCopiedBaseUrl] = useState(false);
  const [toast, setToast] = useState<{ kind: "mint" | "crimson"; msg: string } | null>(null);

  // Modals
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
      const todayUtc = new Date().toISOString().slice(0, 10);

      const [agentsRes, spendRes, logsRes, approvalsRes, settingsRes] =
        await Promise.all([
          supabase.from("agents").select("*").order("created_at", { ascending: false }),
          supabase.from("agent_daily_spend").select("*").eq("spend_date", todayUtc),
          supabase
            .from("request_logs")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(100),
          supabase
            .from("pending_approvals")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(100),
          supabase.from("workspace_settings").select("master_kill_switch").maybeSingle(),
        ]);

      if (agentsRes.data) {
        const spendMap = new Map<string, AgentDailySpend>();
        for (const s of (spendRes.data ?? []) as AgentDailySpend[]) {
          spendMap.set(s.agent_id, s);
        }
        setAgents(
          (agentsRes.data as Agent[]).map((a) => {
            const s = spendMap.get(a.id);
            return {
              ...a,
              daily_budget_usd: Number(a.daily_budget_usd),
              today_spend_usd: Number(s?.total_cost_usd ?? 0),
              today_requests: Number(s?.request_count ?? 0),
              today_blocked: Number(s?.blocked_count ?? 0),
              today_tokens: Number(s?.total_tokens ?? 0),
            };
          })
        );
      }

      if (logsRes.data) setLogs(logsRes.data as RequestLog[]);
      if (approvalsRes.data) setApprovals(approvalsRes.data as PendingApproval[]);
      if (settingsRes.data) {
        setMasterKill(Boolean(settingsRes.data.master_kill_switch));
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  // Real-time Supabase Postgres Changes subscription (RLS scoped automatically)
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("agentgate-live-telemetry")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "request_logs" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const row = payload.new as RequestLog;
            setLogs((prev) => [row, ...prev.filter((r) => r.id !== row.id)].slice(0, 100));
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "pending_approvals" },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const row = payload.new as PendingApproval;
            setApprovals((prev) => [row, ...prev.filter((a) => a.id !== row.id)]);
          } else if (payload.eventType === "UPDATE") {
            const row = payload.new as PendingApproval;
            setApprovals((prev) => prev.map((a) => (a.id === row.id ? row : a)));
          }
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "agent_daily_spend" },
        (payload) => {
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
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "workspace_settings" },
        (payload) => {
          const row = payload.new as { master_kill_switch?: boolean };
          if (typeof row?.master_kill_switch === "boolean") {
            setMasterKill(row.master_kill_switch);
          }
        }
      )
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
          ? "MASTER KILL SWITCH ACTIVE — All traffic halted (403)"
          : "Firewall restored — Agents accepting guarded traffic"
      );
    } catch (err) {
      setMasterKill(prev);
      showToast("crimson", err instanceof Error ? err.message : "Toggle failed.");
    } finally {
      setTogglingMaster(false);
    }
  }

  async function toggleAgentKill(agentId: string, next: boolean) {
    setAgents((prev) =>
      prev.map((a) => (a.id === agentId ? { ...a, kill_switch: next } : a))
    );
    try {
      const res = await fetch(`/api/agents/${agentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kill_switch: next }),
      });
      if (!res.ok) throw new Error("Update failed");
      showToast(
        next ? "crimson" : "mint",
        next ? "Agent frozen (403 on incoming calls)" : "Agent resumed"
      );
    } catch {
      setAgents((prev) =>
        prev.map((a) => (a.id === agentId ? { ...a, kill_switch: !next } : a))
      );
      showToast("crimson", "Could not update agent kill switch.");
    }
  }

  async function resetAgentSpend(agentId: string) {
    try {
      const res = await fetch(`/api/agents/${agentId}/reset-spend`, {
        method: "POST",
      });
      if (!res.ok) throw new Error("Reset failed");
      setAgents((prev) =>
        prev.map((a) =>
          a.id === agentId
            ? {
                ...a,
                today_spend_usd: 0,
                today_requests: 0,
                today_blocked: 0,
                today_tokens: 0,
              }
            : a
        )
      );
      showToast("mint", "Today's spend and rate-limit window reset.");
    } catch {
      showToast("crimson", "Could not reset spend counter.");
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  // Live computed KPIs from real Postgres records
  const totalRequests = logs.length;
  const blockedCount = logs.filter(
    (l) => l.status === "BLOCKED" || l.status === "HELD_FOR_APPROVAL"
  ).length;
  const totalSpendUsd = logs.reduce(
    (sum, l) => sum + Number(l.estimated_cost_usd ?? 0),
    0
  );
  const activeAgents = agents.filter((a) => !a.kill_switch).length;
  const pendingApprovalCount = approvals.filter((a) => a.status === "PENDING").length;

  return (
    <div className="min-h-dvh flex flex-col cyber-grid">
      {/* Sticky Header */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-xl safe-top transition-colors ${
          masterKill
            ? "bg-[#220718]/90 border-crimson/55"
            : "bg-[#0A0F2C]/85 border-white/10"
        }`}
      >
        <div className="mx-auto max-w-6xl safe-x pb-3 flex flex-wrap items-center justify-between gap-3">
          {/* Brand + Live Pill */}
          <div className="flex items-center gap-3 min-w-0">
            <AgentGateLogo size={34} danger={masterKill} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-tight text-white text-lg">
                  Agent<span className={masterKill ? "text-crimson" : "text-mint"}>Gate</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider ${
                    masterKill
                      ? "border-crimson/60 bg-crimson/20 text-crimson"
                      : "border-mint/40 bg-mint/10 text-mint"
                  }`}
                >
                  <span className="relative flex h-2 w-2">
                    <span
                      className={`beacon-ring absolute inline-flex h-full w-full rounded-full ${
                        masterKill ? "bg-crimson" : "bg-mint"
                      }`}
                    />
                    <span
                      className={`relative inline-flex h-2 w-2 rounded-full ${
                        masterKill ? "bg-crimson" : "bg-mint"
                      }`}
                    />
                  </span>
                  {masterKill ? "Kill-Switch Active" : "Firewall Active"}
                </span>
              </div>
              <p className="text-[11px] font-mono text-ink-subtle truncate max-w-[200px] sm:max-w-xs">
                {userEmail}
              </p>
            </div>
          </div>

          {/* Master Kill Switch & Sign Out */}
          <div className="flex items-center gap-2.5">
            <div
              className={`inline-flex items-center gap-2 rounded-2xl border pl-3 pr-1.5 py-0.5 transition ${
                masterKill
                  ? "border-crimson/70 bg-crimson/20 shadow-[0_0_24px_rgba(255,59,92,0.35)]"
                  : "border-white/15 bg-white/[0.04]"
              }`}
            >
              <div className="flex items-center gap-1.5">
                {togglingMaster ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-crimson" aria-hidden="true" />
                ) : (
                  <OctagonAlert
                    className={`w-3.5 h-3.5 ${masterKill ? "text-crimson" : "text-ink-muted"}`}
                    aria-hidden="true"
                  />
                )}
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-white hidden sm:inline">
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
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 mx-auto w-full max-w-6xl safe-x py-6 space-y-6 safe-bottom">
        {/* Toast feedback */}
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
              <ShieldAlert className="w-4 h-4 text-crimson shrink-0" aria-hidden="true" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-mint shrink-0" aria-hidden="true" />
            )}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* Urgent Master Kill Banner */}
        {masterKill && (
          <div
            role="alert"
            className="glass-card-crimson rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3">
              <OctagonAlert className="w-5 h-5 text-crimson shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                  All AI Agents Frozen (HTTP 403)
                </h2>
                <p className="text-xs text-[#ffd4dc] mt-0.5">
                  Every call to <code className="font-mono">/api/v1/chat/completions</code> returns{" "}
                  <code className="font-mono">AGENTGATE_KILL_SWITCH_ACTIVE</code> before reaching upstream LLMs.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => toggleMasterKill(false)}
              className="shrink-0 rounded-xl bg-mint hover:bg-[#33ffc2] px-4 py-2 text-xs font-bold text-[#0A0F2C] transition cursor-pointer"
            >
              Restore Firewall
            </button>
          </div>
        )}

        {/* KPI Cards */}
        <KpiGrid
          totalRequests={totalRequests}
          blockedCount={blockedCount}
          totalSpendUsd={totalSpendUsd}
          activeAgents={activeAgents}
          totalAgents={agents.length}
          masterKillActive={masterKill}
        />

        {/* Single-Row Scrollable Tablist */}
        <div
          role="tablist"
          aria-label="AgentGate dashboard sections"
          className="flex items-center gap-0.5 sm:gap-1 border-b border-white/10 overflow-x-auto ag-tablist"
        >
          {(
            [
              {
                id: "agents",
                shortLabel: `Agents (${agents.length})`,
                label: `Agents (${agents.length})`,
                icon: Cpu,
              },
              {
                id: "approvals",
                shortLabel:
                  pendingApprovalCount > 0 ? `Held (${pendingApprovalCount})` : "Approvals",
                label:
                  pendingApprovalCount > 0
                    ? `Approvals (${pendingApprovalCount})`
                    : "Approvals",
                icon: ShieldAlert,
                alert: pendingApprovalCount > 0,
              },
              { id: "ledger", shortLabel: "Ledger", label: "Action Ledger", icon: Activity },
              { id: "tester", shortLabel: "Test", label: "Test Firewall", icon: FlaskConical },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`ag-tab inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 sm:py-3 text-xs sm:text-sm font-semibold transition cursor-pointer ${
                "alert" in item && item.alert ? "ag-tab-crimson text-amber" : ""
              } ${
                tab === item.id
                  ? "text-white"
                  : "text-ink-muted hover:text-white"
              }`}
            >
              <item.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" aria-hidden="true" />
              <span className="sm:hidden">{item.shortLabel}</span>
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Panels */}
        {tab === "agents" && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-white">Protected Agents</h1>
                <p className="text-xs sm:text-sm text-ink-muted">
                  Each agent gets a unique 128-bit <code className="font-mono text-mint">x-agentgate-id</code>, rate limiter, daily USD cap, and tool gate.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingAgent(null);
                  setAgentModalOpen(true);
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet hover:bg-violet-hover px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_24px_rgba(123,47,255,0.45)] transition cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                New Agent
              </button>
            </div>

            {origin && (
              <div className="glass-card rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-ink-subtle">
                    OpenAI-Compatible Proxy Base URL
                  </div>
                  <code className="text-xs sm:text-sm font-mono text-mint break-all">
                    {`${origin}/api/v1`}
                  </code>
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
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-mint/40 bg-mint/10 hover:bg-mint/20 px-3.5 py-2 text-xs font-semibold text-mint transition cursor-pointer shrink-0 self-start sm:self-center"
                >
                  {copiedBaseUrl ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {copiedBaseUrl ? "Copied URL" : "Copy Base URL"}
                </button>
              </div>
            )}

            {agents.length === 0 ? (
              <div className="glass-card rounded-3xl p-8 sm:p-10 text-center space-y-4">
                <AgentGateLogo size={52} />
                <div className="space-y-1.5">
                  <h2 className="text-lg font-bold text-white">
                    No agents protected yet
                  </h2>
                  <p className="text-sm text-ink-muted max-w-md mx-auto">
                    Create your first agent profile (like &ldquo;Support Bot&rdquo; or &ldquo;Coding Agent&rdquo;) to generate a drop-in OpenAI-compatible proxy snippet.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingAgent(null);
                    setAgentModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-violet hover:bg-violet-hover px-5 py-3 text-sm font-semibold text-white transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  Create First Agent
                </button>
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

        {tab === "approvals" && (
          <ApprovalsQueue
            approvals={approvals}
            onDecision={(updated) => {
              setApprovals((prev) =>
                prev.map((item) => (item.id === updated.id ? updated : item))
              );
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

      {/* Modals */}
      <AgentModal
        key={agentModalOpen ? (editingAgent?.id ?? "new-agent") : "closed"}
        open={agentModalOpen}
        editingAgent={editingAgent}
        onClose={() => {
          setAgentModalOpen(false);
          setEditingAgent(null);
        }}
        onSaved={(saved, isEdit) => {
          setAgents((prev) =>
            isEdit
              ? prev.map((a) => (a.id === saved.id ? saved : a))
              : [saved, ...prev]
          );
          showToast("mint", isEdit ? `Updated ${saved.name}` : `Created ${saved.name}`);
          if (!isEdit) {
            setSnippetAgent(saved);
          }
        }}
      />

      <SnippetModal
        agent={snippetAgent}
        origin={origin}
        onClose={() => setSnippetAgent(null)}
        onKeyRotated={(agentId, newKey) => {
          setAgents((prev) =>
            prev.map((a) => (a.id === agentId ? { ...a, agent_key: newKey } : a))
          );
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
