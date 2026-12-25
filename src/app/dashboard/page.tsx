import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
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
import type { ContextProfile, MemoryNote } from "@/lib/context-engine";
import type { GoalQueueItem, PromptHistoryItem } from "@/components/context-pilot-panel";
import type { SavedCodeReview } from "@/components/code-review-panel";
import { DashboardClient } from "./dashboard-client";

const DEFAULT_CONTEXT_PROFILE: ContextProfile = {
  display_role: "",
  goals: "",
  tech_stack: "",
  brand_voice: "",
  constraints: "Mobile-first, zero fake data, concise steps, $0 free-tier architecture",
  image_video_style: "",
  memory_notes: [],
  auto_pii_scrub: true,
};

async function DashboardLoader() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const now = new Date();
  const todayUtc = now.toISOString().slice(0, 10);
  const currentHourStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours())
  ).toISOString();

  const [
    settingsRes,
    agentsRes,
    spendRes,
    hourlyRes,
    logsRes,
    approvalsRes,
    webhooksRes,
    policiesRes,
    auditRes,
    ctxRes,
    promptsRes,
    goalsRes,
    reviewsRes,
  ] = await Promise.all([
    supabase.from("workspace_settings").select("master_kill_switch").eq("user_id", user.id).maybeSingle(),
    supabase.from("agents").select("*").order("created_at", { ascending: false }),
    supabase.from("agent_daily_spend").select("*").eq("spend_date", todayUtc),
    supabase.from("agent_hourly_spend").select("*").eq("window_hour", currentHourStart),
    supabase.from("request_logs").select("*").order("created_at", { ascending: false }).limit(200),
    supabase.from("pending_approvals").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("alert_webhooks").select("*").order("created_at", { ascending: false }),
    supabase.from("policy_templates").select("*").order("created_at", { ascending: false }),
    supabase.from("audit_events").select("*").order("created_at", { ascending: false }).limit(150),
    supabase.from("context_profiles").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("prompt_history").select("*").order("created_at", { ascending: false }).limit(50),
    supabase.from("goal_queues").select("*").order("created_at", { ascending: false }).limit(30),
    supabase.from("code_reviews").select("*").order("created_at", { ascending: false }).limit(40),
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
  });

  const ctxData = ctxRes.data as (ContextProfile & { memory_notes?: unknown }) | null;
  const initialContextProfile: ContextProfile = ctxData
    ? {
        display_role: ctxData.display_role ?? "",
        goals: ctxData.goals ?? "",
        tech_stack: ctxData.tech_stack ?? "",
        brand_voice: ctxData.brand_voice ?? "",
        constraints: ctxData.constraints ?? DEFAULT_CONTEXT_PROFILE.constraints,
        image_video_style: ctxData.image_video_style ?? "",
        memory_notes: Array.isArray(ctxData.memory_notes) ? (ctxData.memory_notes as MemoryNote[]) : [],
        auto_pii_scrub: ctxData.auto_pii_scrub ?? true,
      }
    : DEFAULT_CONTEXT_PROFILE;

  return (
    <DashboardClient
      userEmail={user.email ?? "operator@agentwall"}
      initialMasterKill={Boolean(settingsRes.data?.master_kill_switch)}
      initialAgents={initialAgents}
      initialLogs={(logsRes.data ?? []) as RequestLog[]}
      initialApprovals={(approvalsRes.data ?? []) as PendingApproval[]}
      initialWebhooks={(webhooksRes.data ?? []) as AlertWebhook[]}
      initialPolicies={(policiesRes.data ?? []) as PolicyTemplate[]}
      initialAuditEvents={(auditRes.data ?? []) as AuditEvent[]}
      initialContextProfile={initialContextProfile}
      initialPromptHistory={(promptsRes.data ?? []) as PromptHistoryItem[]}
      initialGoals={(goalsRes.data ?? []) as GoalQueueItem[]}
      initialCodeReviews={(reviewsRes.data ?? []) as SavedCodeReview[]}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex flex-col items-center justify-center gap-3 bg-canvas text-slate-600">
          <Loader2 className="w-7 h-7 text-[#FF5500] animate-spin" />
          <span className="text-xs font-mono font-bold uppercase tracking-wider">
            Loading AgentWall Control Plane…
          </span>
        </div>
      }
    >
      <DashboardLoader />
    </Suspense>
  );
}
