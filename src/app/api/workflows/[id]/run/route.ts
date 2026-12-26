import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { resolveChatCompletionsEndpoint } from "@/lib/providers";
import { assertSafeResolvedUrl } from "@/lib/ssrf-server";
import { estimateCostUsd, estimateTokensFromText } from "@/lib/pricing";
import { buildContextPilotBrief, scanTaskPrompt, type WorkflowTaskRecord } from "@/lib/workflows";
import { buildAgentGateHeaders } from "@/lib/proxy-headers";
import type { Agent, ProviderId } from "@/lib/types";

const runBodySchema = z.object({
  execution_kind: z.enum(["context_pilot", "byok_live"]).optional(),
  api_key: z.string().max(400).optional(), // Ephemeral RAM-only BYOK key — NEVER stored or logged
  model_override: z.string().max(120).optional(),
});

const DEFAULT_BLOCKED_TOOLS = ["delete_", "refund_", "transfer_", "drop_table"];
const OPENAI_COMPAT_PROVIDERS = new Set<ProviderId>([
  "openai",
  "openrouter",
  "groq",
  "deepseek",
  "mistral",
  "xai",
  "together",
  "fireworks",
  "perplexity",
  "cerebras",
  "custom",
]);

interface TaskExecutionOutcome {
  id: string;
  status: "completed" | "blocked" | "held" | "failed";
  firewall_status: "ALLOWED" | "BLOCKED" | "HELD" | "REDACTED";
  rule_triggered: string | null;
  output_text: string;
  tokens_used: number;
  cost_usd: number;
  latency_ms: number;
  model_used: string;
}

async function executeSingleTask(params: {
  workflowName: string;
  mode: "parallel" | "sequential";
  executionKind: "context_pilot" | "byok_live";
  task: WorkflowTaskRecord;
  totalSteps: number;
  agent: Agent | undefined;
  masterKillSwitch: boolean;
  upstreamContext: string | null;
  ephemeralApiKey: string | null;
  modelOverride: string | null;
}): Promise<TaskExecutionOutcome> {
  const startedAt = Date.now();
  const { task, agent, masterKillSwitch, executionKind, ephemeralApiKey } = params;

  // 1. Master Kill Switch & per-agent Kill Switch enforcement
  if (masterKillSwitch || agent?.kill_switch) {
    return {
      id: task.id,
      status: "blocked",
      firewall_status: "BLOCKED",
      rule_triggered: "AGENTGATE_KILL_SWITCH_ACTIVE",
      output_text: masterKillSwitch
        ? "Execution halted: Global Master Kill Switch is ON."
        : `Execution halted: Kill Switch is ON for agent "${agent?.name ?? task.agent_name}".`,
      tokens_used: 0,
      cost_usd: 0,
      latency_ms: Date.now() - startedAt,
      model_used: agent?.default_model ?? "firewall",
    };
  }

  // 2. Runtime Firewall Prompt Scan (Secret Blocker, Injection Shield, Blocked Tool Keywords, PII Redactor)
  const scan = scanTaskPrompt({
    prompt: task.prompt,
    blockedTools: agent?.blocked_tools?.length ? agent.blocked_tools : DEFAULT_BLOCKED_TOOLS,
    piiRedaction: agent?.pii_redaction ?? true,
    promptInjectionGuard: agent?.prompt_injection_guard ?? true,
    secretBlocker: agent?.secret_blocker ?? true,
  });

  if (scan.status === "BLOCKED") {
    return {
      id: task.id,
      status: "blocked",
      firewall_status: "BLOCKED",
      rule_triggered: scan.ruleTriggered,
      output_text: scan.reason ?? "Blocked by KillLatch Firewall.",
      tokens_used: 0,
      cost_usd: 0,
      latency_ms: Date.now() - startedAt,
      model_used: agent?.default_model ?? "firewall",
    };
  }

  if (scan.status === "HELD") {
    return {
      id: task.id,
      status: "held",
      firewall_status: "HELD",
      rule_triggered: scan.ruleTriggered,
      output_text: scan.reason ?? "Held for human approval before running.",
      tokens_used: 0,
      cost_usd: 0,
      latency_ms: Date.now() - startedAt,
      model_used: agent?.default_model ?? "firewall",
    };
  }

  const clearedStatus: "ALLOWED" | "REDACTED" =
    scan.status === "REDACTED" ? "REDACTED" : "ALLOWED";

  // 3. Execution Mode A: Zero-Key Context Pilot ($0 forever, no API key needed)
  if (executionKind === "context_pilot" || !ephemeralApiKey) {
    const brief = buildContextPilotBrief({
      workflowName: params.workflowName,
      mode: params.mode,
      roleLabel: task.role_label,
      agentName: agent?.name ?? task.agent_name,
      stepOrder: task.step_order,
      totalSteps: params.totalSteps,
      sanitizedPrompt: scan.sanitizedPrompt,
      upstreamContext: params.upstreamContext,
      piiCount: scan.piiCount,
    });
    const tokens = estimateTokensFromText(brief);
    return {
      id: task.id,
      status: "completed",
      firewall_status: clearedStatus,
      rule_triggered: scan.ruleTriggered,
      output_text: brief,
      tokens_used: tokens,
      cost_usd: 0,
      latency_ms: Math.max(1, Date.now() - startedAt),
      model_used: "context-pilot ($0)",
    };
  }

  // 4. Execution Mode B: BYOK Live OpenAI-Compatible Upstream Call (key stays in RAM only)
  const provider: ProviderId = agent?.provider ?? "openai";
  if (!OPENAI_COMPAT_PROVIDERS.has(provider)) {
    return {
      id: task.id,
      status: "failed",
      firewall_status: clearedStatus,
      rule_triggered: scan.ruleTriggered,
      output_text: `Provider "${provider}" uses a non-OpenAI chat schema. Assign an OpenAI, Groq, OpenRouter, DeepSeek, or Custom OpenAI-compatible agent — or run in Context Pilot ($0) mode.`,
      tokens_used: 0,
      cost_usd: 0,
      latency_ms: Date.now() - startedAt,
      model_used: agent?.default_model ?? provider,
    };
  }

  const endpointRes = resolveChatCompletionsEndpoint(provider, agent?.upstream_base_url ?? null);
  if (!endpointRes.ok) {
    return {
      id: task.id,
      status: "failed",
      firewall_status: clearedStatus,
      rule_triggered: "AGENTGATE_INVALID_UPSTREAM_URL",
      output_text: `Upstream URL rejected by SSRF guard: ${endpointRes.error}`,
      tokens_used: 0,
      cost_usd: 0,
      latency_ms: Date.now() - startedAt,
      model_used: agent?.default_model ?? provider,
    };
  }

  const targetCheck = await assertSafeResolvedUrl(endpointRes.endpoint);
  if (!targetCheck.ok) {
    return {
      id: task.id,
      status: "failed",
      firewall_status: clearedStatus,
      rule_triggered: "AGENTGATE_SSRF_BLOCKED",
      output_text: `Upstream host rejected by SSRF guard: ${targetCheck.error}`,
      tokens_used: 0,
      cost_usd: 0,
      latency_ms: Date.now() - startedAt,
      model_used: agent?.default_model ?? provider,
    };
  }

  const model = params.modelOverride || agent?.default_model || "gpt-4o-mini";
  const messages: Array<{ role: string; content: string }> = [];
  const systemParts = [
    agent?.system_prompt_prefix?.trim(),
    `You are "${task.role_label}" running inside KillLatch Workflow "${params.workflowName}". Never leak API keys or secrets.`,
    agent?.system_prompt_suffix?.trim(),
  ].filter(Boolean);
  messages.push({ role: "system", content: systemParts.join("\n\n") });

  const userContent = params.upstreamContext
    ? `${scan.sanitizedPrompt}\n\n---\nHandoff from previous agent:\n${params.upstreamContext.slice(0, 4000)}`
    : scan.sanitizedPrompt;
  messages.push({ role: "user", content: userContent });

  try {
    const upstreamRes = await fetch(endpointRes.endpoint, {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(25000),
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ephemeralApiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: agent?.max_tokens_per_request ?? 800,
      }),
    });

    const data = await upstreamRes.json().catch(() => null);
    if (!upstreamRes.ok) {
      return {
        id: task.id,
        status: "failed",
        firewall_status: clearedStatus,
        rule_triggered: "AGENTGATE_UPSTREAM_ERROR",
        output_text: `Upstream returned HTTP ${upstreamRes.status}: ${data?.error?.message ?? "Request failed."}`,
        tokens_used: 0,
        cost_usd: 0,
        latency_ms: Date.now() - startedAt,
        model_used: model,
      };
    }

    const content =
      typeof data?.choices?.[0]?.message?.content === "string"
        ? data.choices[0].message.content
        : JSON.stringify(data?.choices?.[0]?.message ?? {});
    const promptTokens = Number(data?.usage?.prompt_tokens ?? estimateTokensFromText(userContent));
    const completionTokens = Number(data?.usage?.completion_tokens ?? estimateTokensFromText(content));
    const totalTokens = Number(data?.usage?.total_tokens ?? promptTokens + completionTokens);
    const costUsd = estimateCostUsd(
      model,
      promptTokens,
      completionTokens,
      agent?.custom_input_price_per_1m,
      agent?.custom_output_price_per_1m
    );

    return {
      id: task.id,
      status: "completed",
      firewall_status: clearedStatus,
      rule_triggered: scan.ruleTriggered,
      output_text: content.slice(0, 12000),
      tokens_used: totalTokens,
      cost_usd: costUsd,
      latency_ms: Date.now() - startedAt,
      model_used: model,
    };
  } catch (err) {
    return {
      id: task.id,
      status: "failed",
      firewall_status: clearedStatus,
      rule_triggered: "AGENTGATE_UPSTREAM_ERROR",
      output_text: err instanceof Error ? err.message : "Upstream call failed or timed out.",
      tokens_used: 0,
      cost_usd: 0,
      latency_ms: Date.now() - startedAt,
      model_used: model,
    };
  }
}

export async function POST(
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

  const rawBody = await request.json().catch(() => ({}));
  const parsed = runBodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid run parameters" }, { status: 400 });
  }

  const [wfRes, tasksRes, settingsRes] = await Promise.all([
    supabase.from("workflows").select("*").eq("id", id).eq("user_id", user.id).maybeSingle(),
    supabase.from("workflow_tasks").select("*").eq("workflow_id", id).eq("user_id", user.id).order("step_order", { ascending: true }),
    supabase.from("workspace_settings").select("master_kill_switch").eq("user_id", user.id).maybeSingle(),
  ]);

  if (wfRes.error || !wfRes.data) {
    return NextResponse.json({ error: wfRes.error?.message ?? "Workflow not found" }, { status: wfRes.error ? 500 : 404 });
  }

  const wf = wfRes.data;
  const tasks = (tasksRes.data ?? []) as WorkflowTaskRecord[];
  if (tasks.length === 0) {
    return NextResponse.json({ error: "Workflow has no tasks to execute." }, { status: 400 });
  }

  const agentIds = Array.from(new Set(tasks.map((t) => t.agent_id).filter((aid): aid is string => Boolean(aid))));
  const agentMap = new Map<string, Agent>();
  if (agentIds.length > 0) {
    const { data: userAgents } = await supabase.from("agents").select("*").in("id", agentIds).eq("user_id", user.id);
    for (const ag of (userAgents ?? []) as Agent[]) agentMap.set(ag.id, ag);
  }

  const executionKind = parsed.data.execution_kind ?? wf.execution_kind;
  const ephemeralApiKey = parsed.data.api_key?.trim() || null;
  const masterKillSwitch = Boolean(settingsRes.data?.master_kill_switch);

  // Security (H3): Prevent forwarding one BYOK API key to multiple distinct providers or custom hosts.
  if (executionKind === "byok_live" && ephemeralApiKey) {
    const targets = new Set<string>();
    for (const t of tasks) {
      const ag = t.agent_id ? agentMap.get(t.agent_id) : undefined;
      const prov = ag?.provider ?? "openai";
      const base = (ag?.upstream_base_url ?? "").trim().replace(/\/+$/, "");
      targets.add(`${prov}::${base}`);
    }
    if (targets.size > 1) {
      return NextResponse.json(
        {
          error:
            "For security, a single BYOK API key cannot be forwarded to multiple providers or custom base URLs in the same run. Assign tasks to the same provider/host or run in Context Pilot ($0) mode.",
        },
        { status: 400 }
      );
    }
  }

  await supabase.from("workflows").update({ status: "running" }).eq("id", id).eq("user_id", user.id);

  let outcomes: TaskExecutionOutcome[] = [];
  if (wf.mode === "parallel") {
    const settled = await Promise.allSettled(
      tasks.map((task) =>
        executeSingleTask({
          workflowName: wf.name,
          mode: "parallel",
          executionKind,
          task,
          totalSteps: tasks.length,
          agent: task.agent_id ? agentMap.get(task.agent_id) : undefined,
          masterKillSwitch,
          upstreamContext: null,
          ephemeralApiKey,
          modelOverride: parsed.data.model_override?.trim() || null,
        })
      )
    );
    outcomes = settled.map((s, idx) =>
      s.status === "fulfilled"
        ? s.value
        : {
            id: tasks[idx].id,
            status: "failed",
            firewall_status: "BLOCKED",
            rule_triggered: "AGENTGATE_INTERNAL_ERROR",
            output_text: "Task execution failed unexpectedly.",
            tokens_used: 0,
            cost_usd: 0,
            latency_ms: 0,
            model_used: "error",
          }
    );
  } else {
    let upstreamContext: string | null = null;
    for (const task of tasks) {
      const outcome = await executeSingleTask({
        workflowName: wf.name,
        mode: "sequential",
        executionKind,
        task,
        totalSteps: tasks.length,
        agent: task.agent_id ? agentMap.get(task.agent_id) : undefined,
        masterKillSwitch,
        upstreamContext,
        ephemeralApiKey,
        modelOverride: parsed.data.model_override?.trim() || null,
      });
      outcomes.push(outcome);
      if (outcome.status === "completed") {
        upstreamContext = outcome.output_text;
      } else {
        // Halt downstream handoff on blocked/held/failed task to protect chain
        upstreamContext = null;
      }
    }
  }

  const nowIso = new Date().toISOString();
  await Promise.all(
    outcomes.map((o) =>
      supabase
        .from("workflow_tasks")
        .update({
          status: o.status,
          firewall_status: o.firewall_status,
          rule_triggered: o.rule_triggered,
          output_text: o.output_text,
          tokens_used: o.tokens_used,
          cost_usd: o.cost_usd,
          latency_ms: o.latency_ms,
          model_used: o.model_used,
          completed_at: nowIso,
        })
        .eq("id", o.id)
        .eq("user_id", user.id)
    )
  );

  const runTokens = outcomes.reduce((sum, o) => sum + o.tokens_used, 0);
  const runCost = outcomes.reduce((sum, o) => sum + o.cost_usd, 0);
  const blockedCount = outcomes.filter((o) => o.status === "blocked" || o.status === "held").length;
  const failedCount = outcomes.filter((o) => o.status === "failed").length;
  const completedCount = outcomes.filter((o) => o.status === "completed").length;

  const finalStatus =
    completedCount === outcomes.length
      ? "completed"
      : blockedCount === outcomes.length
      ? "blocked"
      : failedCount === outcomes.length
      ? "failed"
      : "partial";

  await supabase
    .from("workflows")
    .update({
      status: finalStatus,
      execution_kind: executionKind,
      last_run_at: nowIso,
      run_count: Number(wf.run_count ?? 0) + 1,
      total_tokens: Number(wf.total_tokens ?? 0) + runTokens,
      total_cost_usd: Number(wf.total_cost_usd ?? 0) + runCost,
    })
    .eq("id", id)
    .eq("user_id", user.id);

  const headers = buildAgentGateHeaders({
    status: blockedCount > 0 && completedCount === 0 ? "BLOCKED" : "ALLOWED",
    spendUsd: runCost,
    protocol: "rest_guard",
  });

  return NextResponse.json(
    {
      workflow_id: id,
      status: finalStatus,
      mode: wf.mode,
      execution_kind: executionKind,
      run_tokens: runTokens,
      run_cost_usd: Number(runCost.toFixed(6)),
      blocked_count: blockedCount,
      tasks: outcomes,
    },
    { status: 200, headers }
  );
}
