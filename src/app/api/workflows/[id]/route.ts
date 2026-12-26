import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateWorkflowSchema } from "@/lib/workflows";
import type { Agent } from "@/lib/types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [wfRes, tasksRes] = await Promise.all([
    supabase.from("workflows").select("*").eq("id", id).eq("user_id", user.id).maybeSingle(),
    supabase.from("workflow_tasks").select("*").eq("workflow_id", id).eq("user_id", user.id).order("step_order", { ascending: true }),
  ]);

  if (wfRes.error) return NextResponse.json({ error: wfRes.error.message }, { status: 500 });
  if (!wfRes.data) return NextResponse.json({ error: "Workflow not found" }, { status: 404 });

  return NextResponse.json({
    workflow: {
      ...wfRes.data,
      run_count: Number(wfRes.data.run_count ?? 0),
      total_tokens: Number(wfRes.data.total_tokens ?? 0),
      total_cost_usd: Number(wfRes.data.total_cost_usd ?? 0),
      tasks: (tasksRes.data ?? []).map((t) => ({
        ...t,
        agent_key: "", // Redacted
        workflow_name: wfRes.data.name,
        tokens_used: Number(t.tokens_used ?? 0),
        cost_usd: Number(t.cost_usd ?? 0),
        latency_ms: Number(t.latency_ms ?? 0),
      })),
    },
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const raw = await request.json().catch(() => null);
  const parsed = updateWorkflowSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid update payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { data: existing, error: exErr } = await supabase
    .from("workflows")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (exErr) return NextResponse.json({ error: exErr.message }, { status: 500 });
  if (!existing) return NextResponse.json({ error: "Workflow not found" }, { status: 404 });

  const updates: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.description !== undefined) updates.description = parsed.data.description;
  if (parsed.data.mode !== undefined) updates.mode = parsed.data.mode;
  if (parsed.data.execution_kind !== undefined) updates.execution_kind = parsed.data.execution_kind;

  if (Object.keys(updates).length > 0) {
    const { error: upErr } = await supabase.from("workflows").update(updates).eq("id", id).eq("user_id", user.id);
    if (upErr) return NextResponse.json({ error: upErr.message }, { status: 500 });
  }

  if (parsed.data.tasks) {
    const mode = parsed.data.mode ?? existing.mode;
    const agentIds = Array.from(
      new Set(parsed.data.tasks.map((t) => t.agent_id).filter((aid): aid is string => Boolean(aid)))
    );
    const agentMap = new Map<string, Pick<Agent, "id" | "name" | "default_model">>();
    if (agentIds.length > 0) {
      const { data: userAgents } = await supabase
        .from("agents")
        .select("id, name, default_model")
        .in("id", agentIds)
        .eq("user_id", user.id);
      for (const ag of userAgents ?? []) agentMap.set(ag.id, ag);
      for (const aid of agentIds) {
        if (!agentMap.has(aid)) {
          return NextResponse.json({ error: "Referenced agent not found or unauthorized." }, { status: 403 });
        }
      }
    }

    await supabase.from("workflow_tasks").delete().eq("workflow_id", id).eq("user_id", user.id);
    let prevTaskId: string | null = null;
    for (let i = 0; i < parsed.data.tasks.length; i++) {
      const t = parsed.data.tasks[i];
      const ag = t.agent_id ? agentMap.get(t.agent_id) : undefined;
      const inserted = await supabase
        .from("workflow_tasks")
        .insert({
          workflow_id: id,
          user_id: user.id,
          agent_id: ag?.id ?? null,
          agent_key: "", // Never duplicate raw ag_live_ keys into workflow_tasks
          agent_name: ag?.name ?? "Zero-Key Pilot Slot",
          step_order: t.step_order ?? i + 1,
          role_label: t.role_label,
          prompt: t.prompt,
          input_from_task_id: mode === "sequential" ? prevTaskId : null,
          status: "queued",
          firewall_status: "PENDING",
          model_used: ag?.default_model ?? "context-pilot",
        })
        .select("id")
        .single();
      const insertedData = inserted.data as { id: string } | null;
      prevTaskId = insertedData?.id ?? null;
    }
  }

  return NextResponse.json({ ok: true, id });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await supabase.from("workflows").delete().eq("id", id).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
