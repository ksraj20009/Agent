import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateAgentSchema } from "@/lib/validation";
import { validateUpstreamBaseUrl } from "@/lib/providers";
import { logAuditEvent } from "@/lib/audit";
import type { Agent } from "@/lib/types";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid agent ID." }, { status: 400 });
  }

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

  const parsed = updateAgentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid update payload." },
      { status: 400 }
    );
  }

  const patch: Record<string, unknown> = {};
  const d = parsed.data;
  if (d.name !== undefined) patch.name = d.name;
  if (d.description !== undefined) patch.description = d.description;
  if (d.provider !== undefined) patch.provider = d.provider;
  if (d.default_model !== undefined) patch.default_model = d.default_model;
  if (d.max_rpm !== undefined) patch.max_rpm = d.max_rpm;
  if (d.hourly_budget_usd !== undefined) patch.hourly_budget_usd = d.hourly_budget_usd;
  if (d.daily_budget_usd !== undefined) patch.daily_budget_usd = d.daily_budget_usd;
  if (d.custom_input_price_per_1m !== undefined)
    patch.custom_input_price_per_1m = d.custom_input_price_per_1m;
  if (d.custom_output_price_per_1m !== undefined)
    patch.custom_output_price_per_1m = d.custom_output_price_per_1m;
  if (d.blocked_tools !== undefined) {
    patch.blocked_tools = d.blocked_tools.map((t) => t.toLowerCase());
  }
  if (d.allow_tools !== undefined) {
    patch.allow_tools = d.allow_tools.map((t) => t.toLowerCase());
  }
  if (d.pii_redaction !== undefined) patch.pii_redaction = d.pii_redaction;
  if (d.prompt_injection_guard !== undefined)
    patch.prompt_injection_guard = d.prompt_injection_guard;
  if (d.max_tokens_per_request !== undefined)
    patch.max_tokens_per_request = d.max_tokens_per_request;
  if (d.congestion_mode !== undefined) patch.congestion_mode = d.congestion_mode;
  if (d.tags !== undefined) patch.tags = d.tags;
  if (d.kill_switch !== undefined) patch.kill_switch = d.kill_switch;

  if (d.provider && d.provider !== "custom") {
    patch.upstream_base_url = null;
  } else if (d.upstream_base_url !== undefined) {
    if (d.upstream_base_url) {
      const check = validateUpstreamBaseUrl(d.upstream_base_url);
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 400 });
      }
      patch.upstream_base_url = check.normalized;
    } else {
      patch.upstream_base_url = null;
    }
  }

  if (Object.keys(patch).length === 0) {
    return NextResponse.json({ error: "No fields provided to update." }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("agents")
    .update(patch)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      { error: error.code === "PGRST116" ? "Agent not found." : error.message },
      { status: error.code === "PGRST116" ? 404 : 500 }
    );
  }

  await logAuditEvent(supabase, {
    userId: user.id,
    action: d.kill_switch !== undefined && Object.keys(patch).length === 1
      ? d.kill_switch
        ? "AGENT_KILL_SWITCH_ON"
        : "AGENT_KILL_SWITCH_OFF"
      : "AGENT_UPDATED",
    targetType: "agent",
    targetId: data.id,
    targetName: data.name,
    metadata: { updated_fields: Object.keys(patch) },
  });

  return NextResponse.json({
    agent: {
      ...(data as Agent),
      daily_budget_usd: Number(data.daily_budget_usd),
      hourly_budget_usd: Number(data.hourly_budget_usd ?? 2),
      custom_input_price_per_1m:
        data.custom_input_price_per_1m !== null ? Number(data.custom_input_price_per_1m) : null,
      custom_output_price_per_1m:
        data.custom_output_price_per_1m !== null ? Number(data.custom_output_price_per_1m) : null,
    },
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Invalid agent ID." }, { status: 400 });
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: existing } = await supabase
    .from("agents")
    .select("name")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  const { error, count } = await supabase
    .from("agents")
    .delete({ count: "exact" })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!count) {
    return NextResponse.json({ error: "Agent not found." }, { status: 404 });
  }

  await logAuditEvent(supabase, {
    userId: user.id,
    action: "AGENT_DELETED",
    targetType: "agent",
    targetId: id,
    targetName: existing?.name ?? "Deleted Agent",
  });

  return NextResponse.json({ deleted: true, id });
}
