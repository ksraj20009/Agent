import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAgentSchema } from "@/lib/validation";
import { validateUpstreamBaseUrl } from "@/lib/providers";
import { logAuditEvent } from "@/lib/audit";
import type { Agent, AgentDailySpend, AgentHourlySpend, AgentWithSpend } from "@/lib/types";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const todayUtc = now.toISOString().slice(0, 10);
  const currentHourStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), now.getUTCHours())
  ).toISOString();

  const [agentsRes, spendRes, hourlyRes] = await Promise.all([
    supabase.from("agents").select("*").order("created_at", { ascending: false }),
    supabase.from("agent_daily_spend").select("*").eq("spend_date", todayUtc),
    supabase.from("agent_hourly_spend").select("*").eq("window_hour", currentHourStart),
  ]);

  if (agentsRes.error) {
    return NextResponse.json({ error: agentsRes.error.message }, { status: 500 });
  }

  const spendMap = new Map<string, AgentDailySpend>();
  for (const row of (spendRes.data ?? []) as AgentDailySpend[]) {
    spendMap.set(row.agent_id, row);
  }

  const hourlyMap = new Map<string, AgentHourlySpend>();
  for (const row of (hourlyRes.data ?? []) as AgentHourlySpend[]) {
    hourlyMap.set(row.agent_id, row);
  }

  const agents: AgentWithSpend[] = ((agentsRes.data ?? []) as Agent[]).map((agent) => {
    const s = spendMap.get(agent.id);
    const h = hourlyMap.get(agent.id);
    return {
      ...agent,
      daily_budget_usd: Number(agent.daily_budget_usd),
      hourly_budget_usd: Number(agent.hourly_budget_usd ?? 2),
      estimated_saved_usd: Number(agent.estimated_saved_usd ?? 0),
      saved_cache_hits: Number(agent.saved_cache_hits ?? 0),
      custom_input_price_per_1m:
        agent.custom_input_price_per_1m !== null ? Number(agent.custom_input_price_per_1m) : null,
      custom_output_price_per_1m:
        agent.custom_output_price_per_1m !== null ? Number(agent.custom_output_price_per_1m) : null,
      today_spend_usd: Number(s?.total_cost_usd ?? 0),
      today_requests: Number(s?.request_count ?? 0),
      today_blocked: Number(s?.blocked_count ?? 0),
      today_tokens: Number(s?.total_tokens ?? 0),
      hourly_spend_usd: Number(h?.total_cost_usd ?? 0),
    };
  });

  return NextResponse.json({ agents });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createAgentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message ?? "Invalid agent configuration.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  let normalizedUrl: string | null = null;
  if (payload.provider === "custom" && payload.upstream_base_url) {
    const check = validateUpstreamBaseUrl(payload.upstream_base_url);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
    normalizedUrl = check.normalized;
  }

  let normalizedFallbackUrl: string | null = null;
  if (payload.fallback_provider === "custom" && payload.fallback_base_url) {
    const check = validateUpstreamBaseUrl(payload.fallback_base_url);
    if (!check.ok) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }
    normalizedFallbackUrl = check.normalized;
  }

  await supabase
    .from("workspace_settings")
    .upsert({ user_id: user.id }, { onConflict: "user_id", ignoreDuplicates: true });

  const { data, error } = await supabase
    .from("agents")
    .insert({
      user_id: user.id,
      name: payload.name,
      description: payload.description,
      provider: payload.provider,
      upstream_base_url: normalizedUrl,
      default_model: payload.default_model,
      fallback_provider: payload.fallback_provider ?? null,
      fallback_model: payload.fallback_model ?? null,
      fallback_base_url: normalizedFallbackUrl,
      fail_mode: payload.fail_mode,
      max_rpm: payload.max_rpm,
      hourly_budget_usd: payload.hourly_budget_usd,
      daily_budget_usd: payload.daily_budget_usd,
      custom_input_price_per_1m: payload.custom_input_price_per_1m,
      custom_output_price_per_1m: payload.custom_output_price_per_1m,
      blocked_tools: payload.blocked_tools.map((t) => t.toLowerCase()),
      allow_tools: payload.allow_tools.map((t) => t.toLowerCase()),
      pii_redaction: payload.pii_redaction,
      prompt_injection_guard: payload.prompt_injection_guard,
      secret_blocker: payload.secret_blocker,
      deny_by_default: payload.deny_by_default,
      response_cache_enabled: payload.response_cache_enabled,
      cache_ttl_seconds: payload.cache_ttl_seconds,
      shadow_mode: payload.shadow_mode,
      zero_log_mode: payload.zero_log_mode,
      system_prompt_prefix: payload.system_prompt_prefix,
      system_prompt_suffix: payload.system_prompt_suffix,
      downgrade_model: payload.downgrade_model ?? null,
      is_public_trust: payload.is_public_trust,
      trust_description: payload.trust_description,
      max_tokens_per_request: payload.max_tokens_per_request,
      congestion_mode: payload.congestion_mode,
      tags: payload.tags,
      kill_switch: payload.kill_switch,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await logAuditEvent(supabase, {
    userId: user.id,
    action: "AGENT_CREATED",
    targetType: "agent",
    targetId: data.id,
    targetName: data.name,
    metadata: {
      provider: data.provider,
      model: data.default_model,
      max_rpm: data.max_rpm,
      hourly_budget_usd: Number(data.hourly_budget_usd),
      daily_budget_usd: Number(data.daily_budget_usd),
    },
  });

  const agent: AgentWithSpend = {
    ...(data as Agent),
    daily_budget_usd: Number(data.daily_budget_usd),
    hourly_budget_usd: Number(data.hourly_budget_usd ?? 2),
    estimated_saved_usd: Number(data.estimated_saved_usd ?? 0),
    saved_cache_hits: Number(data.saved_cache_hits ?? 0),
    custom_input_price_per_1m:
      data.custom_input_price_per_1m !== null ? Number(data.custom_input_price_per_1m) : null,
    custom_output_price_per_1m:
      data.custom_output_price_per_1m !== null ? Number(data.custom_output_price_per_1m) : null,
    today_spend_usd: 0,
    today_requests: 0,
    today_blocked: 0,
    today_tokens: 0,
    hourly_spend_usd: 0,
  };

  return NextResponse.json({ agent }, { status: 201 });
}
