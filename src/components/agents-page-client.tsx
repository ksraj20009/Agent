"use client";

import { useState, useSyncExternalStore } from "react";
import { Plus, CheckCircle2, ShieldAlert } from "lucide-react";
import type { AgentWithSpend, PolicyTemplate } from "@/lib/types";
import { AppShell } from "@/components/app-shell";
import { AgentCard } from "@/components/agent-card";
import { AgentModal } from "@/components/agent-modal";
import { SnippetModal } from "@/components/snippet-modal";
import { DeleteAgentDialog } from "@/components/delete-agent-dialog";

const subscribeNoop = () => () => {};
const getClientOrigin = () => window.location.origin;
const getServerOrigin = () => "";

export function AgentsPageClient({
  userEmail,
  initialMasterKill,
  initialAgents,
  initialPolicies,
  pendingCount,
}: {
  userEmail: string;
  initialMasterKill: boolean;
  initialAgents: AgentWithSpend[];
  initialPolicies: PolicyTemplate[];
  pendingCount: number;
}) {
  const origin = useSyncExternalStore(subscribeNoop, getClientOrigin, getServerOrigin);
  const [agents, setAgents] = useState<AgentWithSpend[]>(initialAgents);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AgentWithSpend | null>(null);
  const [snippetAgent, setSnippetAgent] = useState<AgentWithSpend | null>(null);
  const [deleting, setDeleting] = useState<AgentWithSpend | null>(null);
  const [toast, setToast] = useState<{ kind: "mint" | "crimson"; msg: string } | null>(null);

  function notify(kind: "mint" | "crimson", msg: string) {
    setToast({ kind, msg });
    setTimeout(() => setToast(null), 2800);
  }

  async function toggleKill(agentId: string, next: boolean) {
    const res = await fetch(`/api/agents/${agentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kill_switch: next }),
    });
    if (res.ok) {
      setAgents((prev) => prev.map((a) => (a.id === agentId ? { ...a, kill_switch: next } : a)));
      notify(next ? "crimson" : "mint", next ? "Agent Kill Switch ACTIVE (403)." : "Agent resumed LIVE.");
    }
  }

  async function resetSpend(agentId: string) {
    const res = await fetch(`/api/agents/${agentId}/reset-spend`, { method: "POST" });
    if (res.ok) {
      setAgents((prev) =>
        prev.map((a) => (a.id === agentId ? { ...a, today_spend_usd: 0, hourly_spend_usd: 0 } : a))
      );
      notify("mint", "Spend & RPM counters reset.");
    }
  }

  async function cloneAgent(agentId: string) {
    const res = await fetch(`/api/agents/${agentId}/clone`, { method: "POST" });
    const data = await res.json();
    if (res.ok && data.agent) {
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
      notify("mint", `Cloned "${cloned.name}" with all guardrails.`);
    } else {
      notify("crimson", data.error ?? "Clone failed.");
    }
  }

  return (
    <AppShell
      userEmail={userEmail}
      masterKillActive={initialMasterKill}
      pendingCount={pendingCount}
      title="Agent Studio"
      subtitle="Create, clone, configure fallback routing, caching, fail modes & 1-line SDK snippets"
      headerRight={
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl btn-orange px-3.5 py-2 text-xs font-bold cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">New Agent</span>
        </button>
      }
    >
      <div className="space-y-5">
        {toast && (
          <div className={`rounded-xl border px-4 py-2.5 text-xs font-mono flex items-center gap-2 ${toast.kind === "mint" ? "border-mint/40 bg-mint/12 text-mint" : "border-crimson/45 bg-crimson/12 text-crimson"}`}>
            {toast.kind === "mint" ? <CheckCircle2 className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
            {toast.msg}
          </div>
        )}

        {agents.length === 0 ? (
          <div className="glass-card rounded-3xl p-10 text-center space-y-3">
            <h2 className="text-lg font-black text-ink">No protected agents yet</h2>
            <p className="text-xs text-ink-muted max-w-md mx-auto">
              Create your first agent profile to get a unique <code className="font-mono text-brand">ag_live_...</code> key, fallback routing, response caching, and Public Trust Page.
            </p>
            <button
              type="button"
              onClick={() => { setEditing(null); setModalOpen(true); }}
              className="inline-flex items-center gap-2 rounded-xl btn-orange px-5 py-2.5 text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Create First Agent
            </button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
            {agents.map((a) => (
              <AgentCard
                key={a.id}
                agent={a}
                masterKillActive={initialMasterKill}
                onToggleKillSwitch={toggleKill}
                onSnippetClick={(ag) => setSnippetAgent(ag)}
                onEditClick={(ag) => { setEditing(ag); setModalOpen(true); }}
                onDeleteClick={(ag) => setDeleting(ag)}
                onResetSpend={resetSpend}
                onCloneClick={cloneAgent}
              />
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <AgentModal
          open={modalOpen}
          editingAgent={editing}
          customPolicies={initialPolicies}
          onClose={() => setModalOpen(false)}
          onSaved={(saved, isEdit) => {
            setAgents((prev) =>
              isEdit ? prev.map((a) => (a.id === saved.id ? saved : a)) : [saved, ...prev]
            );
            notify("mint", isEdit ? `Updated "${saved.name}".` : `Created "${saved.name}".`);
          }}
        />
      )}

      {snippetAgent && (
        <SnippetModal
          agent={snippetAgent}
          origin={origin}
          onClose={() => setSnippetAgent(null)}
          onKeyRotated={(agentId, newKey) => {
            setAgents((prev) => prev.map((a) => (a.id === agentId ? { ...a, agent_key: newKey } : a)));
            setSnippetAgent((prev) => (prev && prev.id === agentId ? { ...prev, agent_key: newKey } : prev));
            notify("mint", "Rotated agent_key successfully.");
          }}
        />
      )}

      {deleting && (
        <DeleteAgentDialog
          agent={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={(id) => {
            setAgents((prev) => prev.filter((a) => a.id !== id));
            notify("crimson", "Agent deleted.");
          }}
        />
      )}
    </AppShell>
  );
}
