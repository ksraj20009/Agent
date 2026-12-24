import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAgentSchema } from "@/lib/validation";
import { validateUpstreamBaseUrl } from "@/lib/providers";
import type { Agent, AgentDailySpend, AgentWithSpend } from "@/lib/types";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const todayUtc = new Date().toISOString().slice(0, 10);

  const [agentsRes, spendRes] = await Promise.all([
    supabase
      .from("agents")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("agent_daily_spend")
      .select("*")
      .eq("spend_date", todayUtc),
  ]);

  if (agentsRes.error) {
    return NextResponse.json({ error: agentsRes.error.message }, { status: 500 });
  }

  const spendMap = new Map<string, AgentDailySpend>();
  for (const row of (spendRes.data ?? []) as AgentDailySpend[]) {
    spendMap.set(row.agent_id, row);
  }

  const agents: AgentWithSpend[] = ((agentsRes.data ?? []) as Agent[]).map((agent) => {
    const s = spendMap.get(agent.id);
    return {
      ...agent,
      daily_budget_usd: Number(agent.daily_budget_usd),
      today_spend_usd: Number(s?.total_cost_usd ?? 0),
      today_requests: Number(s?.request_count ?? 0),
      today_blocked: Number(s?.blocked_count ?? 0),
      today_tokens: Number(s?.total_tokens ?? 0),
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

  // Ensure workspace_settings row exists for this user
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
      max_rpm: payload.max_rpm,
      daily_budget_usd: payload.daily_budget_usd,
      blocked_tools: payload.blocked_tools.map((t) => t.toLowerCase()),
      kill_switch: payload.kill_switch,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const agent: AgentWithSpend = {
    ...(data as Agent),
    daily_budget_usd: Number(data.daily_budget_usd),
    today_spend_usd: 0,
    today_requests: 0,
    today_blocked: 0,
    today_tokens: 0,
  };

  return NextResponse.json({ agent }, { status: 201 });
}
