import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Agent, AgentDailySpend, AgentHourlySpend, AgentWithSpend, PolicyTemplate } from "@/lib/types";
import { AgentsPageClient } from "@/components/agents-page-client";

async function AgentsLoader() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const now = new Date();
  const todayUtc = now.toISOString().slice(0, 10);
  const currentHourStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours())).toISOString();

  const [settingsRes, agentsRes, spendRes, hourlyRes, policiesRes, pendingRes] = await Promise.all([
    supabase.from("workspace_settings").select("master_kill_switch").eq("user_id", user.id).maybeSingle(),
    supabase.from("agents").select("*").order("created_at", { ascending: false }),
    supabase.from("agent_daily_spend").select("*").eq("spend_date", todayUtc),
    supabase.from("agent_hourly_spend").select("*").eq("window_hour", currentHourStart),
    supabase.from("policy_templates").select("*").order("created_at", { ascending: false }),
    supabase.from("pending_approvals").select("id", { count: "exact", head: true }).eq("status", "PENDING"),
  ]);

  const spendMap = new Map<string, AgentDailySpend>();
  for (const s of (spendRes.data ?? []) as AgentDailySpend[]) spendMap.set(s.agent_id, s);
  const hourlyMap = new Map<string, AgentHourlySpend>();
  for (const h of (hourlyRes.data ?? []) as AgentHourlySpend[]) hourlyMap.set(h.agent_id, h);

  const initialAgents: AgentWithSpend[] = ((agentsRes.data ?? []) as Agent[]).map((a) => {
    const s = spendMap.get(a.id);
    const h = hourlyMap.get(a.id);
    return {
      ...a,
      daily_budget_usd: Number(a.daily_budget_usd),
      hourly_budget_usd: Number(a.hourly_budget_usd ?? 2),
      estimated_saved_usd: Number(a.estimated_saved_usd ?? 0),
      saved_cache_hits: Number(a.saved_cache_hits ?? 0),
      custom_input_price_per_1m: a.custom_input_price_per_1m !== null ? Number(a.custom_input_price_per_1m) : null,
      custom_output_price_per_1m: a.custom_output_price_per_1m !== null ? Number(a.custom_output_price_per_1m) : null,
      today_spend_usd: Number(s?.total_cost_usd ?? 0),
      today_requests: Number(s?.request_count ?? 0),
      today_blocked: Number(s?.blocked_count ?? 0),
      today_tokens: Number(s?.total_tokens ?? 0),
      hourly_spend_usd: Number(h?.total_cost_usd ?? 0),
    };
  });

  return (
    <AgentsPageClient
      userEmail={user.email ?? "operator@killlatch"}
      initialMasterKill={Boolean(settingsRes.data?.master_kill_switch)}
      initialAgents={initialAgents}
      initialPolicies={(policiesRes.data ?? []) as PolicyTemplate[]}
      pendingCount={pendingRes.count ?? 0}
    />
  );
}

export default function AgentsPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh flex items-center justify-center bg-canvas"><Loader2 className="w-7 h-7 animate-spin text-brand" /></div>}>
      <AgentsLoader />
    </Suspense>
  );
}
