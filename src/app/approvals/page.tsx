import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Agent, AgentWithSpend, AlertWebhook, AuditEvent, PendingApproval, PolicyTemplate } from "@/lib/types";
import { ApprovalsPageClient } from "@/components/approvals-page-client";

async function ApprovalsLoader() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [settingsRes, approvalsRes, agentsRes, whRes, polRes, auditRes] = await Promise.all([
    supabase.from("workspace_settings").select("master_kill_switch").eq("user_id", user.id).maybeSingle(),
    supabase.from("pending_approvals").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("agents").select("*").order("created_at", { ascending: false }),
    supabase.from("alert_webhooks").select("*").order("created_at", { ascending: false }),
    supabase.from("policy_templates").select("*").order("created_at", { ascending: false }),
    supabase.from("audit_events").select("*").order("created_at", { ascending: false }).limit(100),
  ]);

  const initialAgents: AgentWithSpend[] = ((agentsRes.data ?? []) as Agent[]).map((a) => ({
    ...a,
    daily_budget_usd: Number(a.daily_budget_usd),
    hourly_budget_usd: Number(a.hourly_budget_usd ?? 2),
    today_spend_usd: 0,
    today_requests: 0,
    today_blocked: 0,
    today_tokens: 0,
    hourly_spend_usd: 0,
  }));

  return (
    <ApprovalsPageClient
      userEmail={user.email ?? "operator@agentwall"}
      initialMasterKill={Boolean(settingsRes.data?.master_kill_switch)}
      initialApprovals={(approvalsRes.data ?? []) as PendingApproval[]}
      initialAgents={initialAgents}
      initialWebhooks={(whRes.data ?? []) as AlertWebhook[]}
      initialPolicies={(polRes.data ?? []) as PolicyTemplate[]}
      initialAuditEvents={(auditRes.data ?? []) as AuditEvent[]}
    />
  );
}

export default function ApprovalsPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh flex items-center justify-center bg-canvas"><Loader2 className="w-7 h-7 animate-spin text-brand" /></div>}>
      <ApprovalsLoader />
    </Suspense>
  );
}
