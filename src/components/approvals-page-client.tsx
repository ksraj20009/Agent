"use client";

import { useState } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import type { AgentWithSpend, AlertWebhook, AuditEvent, PendingApproval, PolicyTemplate } from "@/lib/types";
import { AppShell } from "@/components/app-shell";
import { ApprovalsQueue } from "@/components/approvals-queue";
import { PoliciesAlertsPanel } from "@/components/policies-alerts-panel";
import type { PolicyBlueprint } from "@/lib/security-shields";

export function ApprovalsPageClient({
  userEmail,
  initialMasterKill,
  initialApprovals,
  initialAgents,
  initialWebhooks,
  initialPolicies,
  initialAuditEvents,
}: {
  userEmail: string;
  initialMasterKill: boolean;
  initialApprovals: PendingApproval[];
  initialAgents: AgentWithSpend[];
  initialWebhooks: AlertWebhook[];
  initialPolicies: PolicyTemplate[];
  initialAuditEvents: AuditEvent[];
}) {
  const [approvals, setApprovals] = useState(initialApprovals);
  const [webhooks, setWebhooks] = useState(initialWebhooks);
  const [policies, setPolicies] = useState(initialPolicies);
  const [toast, setToast] = useState<{ kind: "mint" | "crimson"; msg: string } | null>(null);

  function notify(kind: "mint" | "crimson", msg: string) {
    setToast({ kind, msg });
    setTimeout(() => setToast(null), 2800);
  }

  async function applyPolicy(agentId: string, bp: PolicyBlueprint | PolicyTemplate) {
    const res = await fetch(`/api/agents/${agentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        max_rpm: bp.max_rpm,
        hourly_budget_usd: bp.hourly_budget_usd,
        daily_budget_usd: bp.daily_budget_usd,
        blocked_tools: bp.blocked_tools,
        allow_tools: bp.allow_tools,
        pii_redaction: bp.pii_redaction,
        prompt_injection_guard: bp.prompt_injection_guard,
        max_tokens_per_request: bp.max_tokens_per_request,
        congestion_mode: bp.congestion_mode,
      }),
    });
    if (res.ok) notify("mint", `Applied "${bp.name}".`);
  }

  const pendingCount = approvals.filter((a) => a.status === "PENDING").length;

  return (
    <AppShell
      userEmail={userEmail}
      masterKillActive={initialMasterKill}
      pendingCount={pendingCount}
      title="Pending Approvals & Alerts"
      subtitle="1-tap approve/reject held high-risk tool calls + Discord, Telegram & Slack webhooks"
    >
      <div className="space-y-8">
        {toast && (
          <div className={`rounded-xl border px-4 py-2.5 text-xs font-mono flex items-center gap-2 ${toast.kind === "mint" ? "border-mint/40 bg-mint/12 text-mint" : "border-crimson/45 bg-crimson/12 text-crimson"}`}>
            {toast.kind === "mint" ? <CheckCircle2 className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
            {toast.msg}
          </div>
        )}
        <ApprovalsQueue
          approvals={approvals}
          onDecision={(updated) => {
            setApprovals((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
            notify(updated.status === "APPROVED" ? "mint" : "crimson", `Action ${updated.status.toLowerCase()}.`);
          }}
        />
        <div className="pt-4 border-t border-line">
          <PoliciesAlertsPanel
            agents={initialAgents}
            webhooks={webhooks}
            policies={policies}
            auditEvents={initialAuditEvents}
            onWebhooksChange={setWebhooks}
            onPoliciesChange={setPolicies}
            onApplyPolicyToAgent={applyPolicy}
            onNotify={notify}
          />
        </div>
      </div>
    </AppShell>
  );
}
