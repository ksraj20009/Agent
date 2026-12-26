import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createWorkflowSchema, type WorkflowRecord, type WorkflowTaskRecord } from "@/lib/workflows";
import { logAuditEvent } from "@/lib/audit";
import type { Agent } from "@/lib/types";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [wfRes, tasksRes] = await Promise.all([
    supabase.from("workflows").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("workflow_tasks").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(200),
  ]);

  if (wfRes.error) {
    return NextResponse.json({ error: wfRes.error.message }, { status: 500 });
  }
  if (tasksRes.error) {
    return NextResponse.json({ error: tasksRes.error.message }, { status: 500 });
  }

  const wfMap = new Map<string, WorkflowRecord>();
  const workflows: WorkflowRecord[] = (wfRes.data ?? []).map((row) => {
    const wf: WorkflowRecord = {
      id: row.id,
      user_id: row.user_id,
      name: row.name,
      description: row.description ?? "",
      mode: row.mode,
      execution_kind: row.execution_kind,
      status: row.status,
      last_run_at: row.last_run_at,
      run_count: Number(row.run_count ?? 0),
      total_tokens: Number(row.total_tokens ?? 0),
      total_cost_usd: Number(row.total_cost_usd ?? 0),
      created_at: row.created_at,
      updated_at: row.updated_at,
      tasks: [],
    };
    wfMap.set(wf.id, wf);
    return wf;
  });

  const allTasks: WorkflowTaskRecord[] = (tasksRes.data ?? []).map((row) => {
    const parent = wfMap.get(row.workflow_id);
    const task: WorkflowTaskRecord = {
      id: row.id,
      workflow_id: row.workflow_id,
      workflow_name: parent?.name ?? "Workflow",
      user_id: row.user_id,
      agent_id: row.agent_id,
      agent_key: "", // Redacted: never return raw ag_live_ keys in workflow listings
      agent_name: row.agent_name ?? "Unassigned Agent",
      step_order: Number(row.step_order ?? 1),
      role_label: row.role_label ?? "Agent",
      prompt: row.prompt ?? "",
      input_from_task_id: row.input_from_task_id ?? null,
      status: row.status,
      output_text: row.output_text ?? "",
      firewall_status: row.firewall_status,
      rule_triggered: row.rule_triggered ?? null,
      tokens_used: Number(row.tokens_used ?? 0),
      cost_usd: Number(row.cost_usd ?? 0),
      latency_ms: Number(row.latency_ms ?? 0),
      model_used: row.model_used ?? "",
      created_at: row.created_at,
      completed_at: row.completed_at ?? null,
    };
    if (parent) parent.tasks.push(task);
    return task;
  });

  for (const wf of workflows) {
    wf.tasks.sort((a, b) => a.step_order - b.step_order);
  }

  return NextResponse.json({
    workflows,
    tasks: allTasks,
  });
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

  const raw = await request.json().catch(() => null);
  const parsed = createWorkflowSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid workflow payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const agentIds = Array.from(
    new Set(input.tasks.map((t) => t.agent_id).filter((id): id is string => Boolean(id)))
  );

  const agentMap = new Map<string, Pick<Agent, "id" | "name" | "default_model">>();
  if (agentIds.length > 0) {
    const { data: userAgents, error: agErr } = await supabase
      .from("agents")
      .select("id, name, default_model")
      .in("id", agentIds)
      .eq("user_id", user.id);
    if (agErr) {
      return NextResponse.json({ error: agErr.message }, { status: 500 });
    }
    for (const ag of userAgents ?? []) {
      agentMap.set(ag.id, ag);
    }
    for (const id of agentIds) {
      if (!agentMap.has(id)) {
        return NextResponse.json({ error: "Referenced agent not found or unauthorized." }, { status: 403 });
      }
    }
  }

  const { data: wfRow, error: wfErr } = await supabase
    .from("workflows")
    .insert({
      user_id: user.id,
      name: input.name,
      description: input.description,
      mode: input.mode,
      execution_kind: input.execution_kind,
      status: "draft",
    })
    .select("*")
    .single();

  if (wfErr || !wfRow) {
    return NextResponse.json({ error: wfErr?.message ?? "Failed to create workflow" }, { status: 500 });
  }

  const insertedTasks: WorkflowTaskRecord[] = [];
  let prevTaskId: string | null = null;

  for (let i = 0; i < input.tasks.length; i++) {
    const t = input.tasks[i];
    const ag = t.agent_id ? agentMap.get(t.agent_id) : undefined;
    const taskInsertRes = await supabase
      .from("workflow_tasks")
      .insert({
        workflow_id: wfRow.id,
        user_id: user.id,
        agent_id: ag?.id ?? null,
        agent_key: "", // Never duplicate raw ag_live_ keys into workflow_tasks
        agent_name: ag?.name ?? "Zero-Key Pilot Slot",
        step_order: t.step_order ?? i + 1,
        role_label: t.role_label,
        prompt: t.prompt,
        input_from_task_id: input.mode === "sequential" ? prevTaskId : null,
        status: "queued",
        firewall_status: "PENDING",
        model_used: ag?.default_model ?? "context-pilot",
      })
      .select("*")
      .single();

    const taskRow = taskInsertRes.data as WorkflowTaskRecord | null;
    const taskErr = taskInsertRes.error;

    if (taskErr || !taskRow) {
      return NextResponse.json({ error: taskErr?.message ?? "Failed to create workflow task" }, { status: 500 });
    }
    prevTaskId = taskRow.id;
    insertedTasks.push({
      ...taskRow,
      workflow_name: wfRow.name,
      tokens_used: Number(taskRow.tokens_used ?? 0),
      cost_usd: Number(taskRow.cost_usd ?? 0),
      latency_ms: Number(taskRow.latency_ms ?? 0),
    });
  }

  await logAuditEvent(supabase, {
    userId: user.id,
    action: "WORKFLOW_CREATED",
    targetType: "workflow",
    targetId: wfRow.id,
    targetName: wfRow.name,
    metadata: { mode: wfRow.mode, execution_kind: wfRow.execution_kind, steps: insertedTasks.length },
  });

  return NextResponse.json(
    {
      workflow: {
        ...wfRow,
        run_count: Number(wfRow.run_count ?? 0),
        total_tokens: Number(wfRow.total_tokens ?? 0),
        total_cost_usd: Number(wfRow.total_cost_usd ?? 0),
        tasks: insertedTasks,
      },
    },
    { status: 201 }
  );
}
