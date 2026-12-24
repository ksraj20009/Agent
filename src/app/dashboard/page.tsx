import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type {
  Agent,
  AgentDailySpend,
  AgentWithSpend,
  PendingApproval,
  RequestLog,
} from "@/lib/types";
import { DashboardClient } from "./dashboard-client";

async function DashboardLoader() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const todayUtc = new Date().toISOString().slice(0, 10);

  const [settingsRes, agentsRes, spendRes, logsRes, approvalsRes] =
    await Promise.all([
      supabase
        .from("workspace_settings")
        .select("master_kill_switch")
        .eq("user_id", user.id)
        .maybeSingle(),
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
    ]);

  const spendMap = new Map<string, AgentDailySpend>();
  for (const s of (spendRes.data ?? []) as AgentDailySpend[]) {
    spendMap.set(s.agent_id, s);
  }

  const initialAgents: AgentWithSpend[] = ((agentsRes.data ?? []) as Agent[]).map((a) => {
    const s = spendMap.get(a.id);
    return {
      ...a,
      daily_budget_usd: Number(a.daily_budget_usd),
      today_spend_usd: Number(s?.total_cost_usd ?? 0),
      today_requests: Number(s?.request_count ?? 0),
      today_blocked: Number(s?.blocked_count ?? 0),
      today_tokens: Number(s?.total_tokens ?? 0),
    };
  });

  return (
    <DashboardClient
      userEmail={user.email ?? "operator@agentgate"}
      initialMasterKill={Boolean(settingsRes.data?.master_kill_switch)}
      initialAgents={initialAgents}
      initialLogs={(logsRes.data ?? []) as RequestLog[]}
      initialApprovals={(approvalsRes.data ?? []) as PendingApproval[]}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex flex-col items-center justify-center gap-3 bg-canvas text-ink-muted">
          <Loader2 className="w-7 h-7 text-mint animate-spin" />
          <span className="text-xs font-mono uppercase tracking-wider">
            Loading AgentGate Control Plane…
          </span>
        </div>
      }
    >
      <DashboardLoader />
    </Suspense>
  );
}
