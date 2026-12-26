import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/app-shell";
import { WorkflowsStudio } from "@/components/workflows-studio";
import type { Agent } from "@/lib/types";
import type { WorkflowRecord, WorkflowTaskRecord } from "@/lib/workflows";

async function WorkflowsLoader() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/workflows");

  const [settingsRes, pendingRes, agentsRes, wfRes, tasksRes] = await Promise.all([
    supabase.from("workspace_settings").select("master_kill_switch").eq("user_id", user.id).maybeSingle(),
    supabase.from("pending_approvals").select("id", { count: "exact", head: true }).eq("status", "PENDING"),
    supabase.from("agents").select("id, name, provider, default_model, kill_switch").eq("user_id", user.id).order("created_at", { ascending: false }),
    supabase.from("workflows").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
    supabase.from("workflow_tasks").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(200),
  ]);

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

  const tasks: WorkflowTaskRecord[] = (tasksRes.data ?? []).map((row) => {
    const parent = wfMap.get(row.workflow_id);
    const task: WorkflowTaskRecord = {
      id: row.id,
      workflow_id: row.workflow_id,
      workflow_name: parent?.name ?? "Workflow",
      user_id: row.user_id,
      agent_id: row.agent_id,
      agent_key: "", // Redacted
      agent_name: row.agent_name ?? "Zero-Key Pilot Slot",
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

  return (
    <AppShell
      userEmail={user.email ?? "operator@killlatch"}
      masterKillActive={Boolean(settingsRes.data?.master_kill_switch)}
      pendingCount={pendingRes.count ?? 0}
      title="Multi-Agent Workflows Studio"
      subtitle="Run 2+ agents in parallel or sequential handoff — every step guarded by KillLatch"
    >
      <WorkflowsStudio
        initialWorkflows={workflows}
        initialTasks={tasks}
        agents={(agentsRes.data ?? []) as Pick<Agent, "id" | "name" | "provider" | "default_model" | "kill_switch">[]}
        masterKillActive={Boolean(settingsRes.data?.master_kill_switch)}
      />
    </AppShell>
  );
}

export default function WorkflowsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center bg-canvas">
          <Loader2 className="w-7 h-7 animate-spin text-brand" />
        </div>
      }
    >
      <WorkflowsLoader />
    </Suspense>
  );
}
