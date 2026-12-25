import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logAuditEvent } from "@/lib/audit";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) return NextResponse.json({ error: "Invalid agent ID." }, { status: 400 });

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data: src, error: readErr } = await supabase
    .from("agents")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (readErr || !src) return NextResponse.json({ error: "Agent not found." }, { status: 404 });

  const { data: cloned, error } = await supabase
    .from("agents")
    .insert({
      user_id: user.id,
      name: `${src.name} (Copy)`.slice(0, 80),
      description: src.description,
      provider: src.provider,
      upstream_base_url: src.upstream_base_url,
      default_model: src.default_model,
      fallback_provider: src.fallback_provider,
      fallback_model: src.fallback_model,
      fallback_base_url: src.fallback_base_url,
      fail_mode: src.fail_mode,
      max_rpm: src.max_rpm,
      hourly_budget_usd: src.hourly_budget_usd,
      daily_budget_usd: src.daily_budget_usd,
      custom_input_price_per_1m: src.custom_input_price_per_1m,
      custom_output_price_per_1m: src.custom_output_price_per_1m,
      blocked_tools: src.blocked_tools,
      allow_tools: src.allow_tools,
      pii_redaction: src.pii_redaction,
      prompt_injection_guard: src.prompt_injection_guard,
      secret_blocker: src.secret_blocker,
      deny_by_default: src.deny_by_default,
      response_cache_enabled: src.response_cache_enabled,
      cache_ttl_seconds: src.cache_ttl_seconds,
      shadow_mode: src.shadow_mode,
      zero_log_mode: src.zero_log_mode,
      system_prompt_prefix: src.system_prompt_prefix,
      system_prompt_suffix: src.system_prompt_suffix,
      downgrade_model: src.downgrade_model,
      max_tokens_per_request: src.max_tokens_per_request,
      congestion_mode: src.congestion_mode,
      tags: src.tags,
      kill_switch: false,
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await logAuditEvent(supabase, {
    userId: user.id,
    action: "AGENT_CLONED",
    targetType: "agent",
    targetId: cloned.id,
    targetName: cloned.name,
    metadata: { cloned_from: src.id },
  });

  return NextResponse.json({ agent: cloned }, { status: 201 });
}
