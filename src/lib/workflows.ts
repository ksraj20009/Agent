import { z } from "zod";
import {
  detectPromptInjection,
  detectSecretLeak,
  redactPiiText,
} from "@/lib/security-shields";

export type WorkflowMode = "parallel" | "sequential";
export type WorkflowExecutionKind = "context_pilot" | "byok_live";
export type WorkflowStatus = "draft" | "running" | "completed" | "partial" | "blocked" | "failed";
export type WorkflowTaskStatus =
  | "queued"
  | "running"
  | "allowed"
  | "blocked"
  | "held"
  | "completed"
  | "failed";
export type WorkflowFirewallStatus = "PENDING" | "ALLOWED" | "BLOCKED" | "HELD" | "REDACTED";

export interface WorkflowTaskRecord {
  id: string;
  workflow_id: string;
  workflow_name?: string;
  user_id: string;
  agent_id: string | null;
  agent_key: string;
  agent_name: string;
  step_order: number;
  role_label: string;
  prompt: string;
  input_from_task_id: string | null;
  status: WorkflowTaskStatus;
  output_text: string;
  firewall_status: WorkflowFirewallStatus;
  rule_triggered: string | null;
  tokens_used: number;
  cost_usd: number;
  latency_ms: number;
  model_used: string;
  created_at: string;
  completed_at: string | null;
}

export interface WorkflowRecord {
  id: string;
  user_id: string;
  name: string;
  description: string;
  mode: WorkflowMode;
  execution_kind: WorkflowExecutionKind;
  status: WorkflowStatus;
  last_run_at: string | null;
  run_count: number;
  total_tokens: number;
  total_cost_usd: number;
  created_at: string;
  updated_at: string;
  tasks: WorkflowTaskRecord[];
}

export const workflowTaskInputSchema = z.object({
  agent_id: z.string().uuid().nullable().optional(),
  role_label: z.string().trim().min(1).max(60).default("Agent"),
  prompt: z.string().trim().min(1).max(12000),
  step_order: z.number().int().min(1).max(20).optional(),
});

export const createWorkflowSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(600).optional().default(""),
  mode: z.enum(["parallel", "sequential"]).default("parallel"),
  execution_kind: z.enum(["context_pilot", "byok_live"]).default("context_pilot"),
  tasks: z.array(workflowTaskInputSchema).min(1).max(6),
});

export const updateWorkflowSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(600).optional(),
  mode: z.enum(["parallel", "sequential"]).optional(),
  execution_kind: z.enum(["context_pilot", "byok_live"]).optional(),
  tasks: z.array(workflowTaskInputSchema).min(1).max(6).optional(),
});

export interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
  mode: WorkflowMode;
  badge: string;
  tasks: Array<{ role_label: string; prompt: string }>;
}

export const WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
  {
    id: "builder-security",
    name: "Builder + Security Reviewer",
    description: "Agent A drafts production code or architecture; Agent B audits it for OWASP flaws, secrets, and edge cases.",
    mode: "sequential",
    badge: "Most Popular",
    tasks: [
      {
        role_label: "Agent A · Builder",
        prompt:
          "Design a minimal, production-ready REST endpoint for creating webhook subscriptions with Zod validation, idempotency keys, and clear error codes.",
      },
      {
        role_label: "Agent B · Security Reviewer",
        prompt:
          "Audit the previous agent's design for SSRF, auth bypass, secret leakage, rate-limit gaps, and missing RLS checks. Return prioritized fixes.",
      },
    ],
  },
  {
    id: "research-writer",
    name: "Researcher + Launch Writer",
    description: "Run two specialists in parallel: one gathers positioning angles, one drafts your viral X/LinkedIn thread.",
    mode: "parallel",
    badge: "Growth",
    tasks: [
      {
        role_label: "Agent A · Market Researcher",
        prompt:
          "List the top 5 pain points solo founders face when shipping autonomous AI agents (unexpected bills, runaway loops, prompt injections) with sharp stats ideas to verify.",
      },
      {
        role_label: "Agent B · Launch Copywriter",
        prompt:
          "Draft a punchy 5-post launch thread introducing KillLatch — the $0 free runtime firewall and kill switch for AI agents with 1-line setup.",
      },
    ],
  },
  {
    id: "support-policy",
    name: "Support Bot + Policy Auditor",
    description: "Keep customer replies safe by pairing a fast support agent with a strict refund/compliance reviewer.",
    mode: "sequential",
    badge: "Safety",
    tasks: [
      {
        role_label: "Agent A · Support Responder",
        prompt:
          "Draft a calm, helpful response to a user asking for an urgent duplicate-charge refund without promising amounts over $50 before verification.",
      },
      {
        role_label: "Agent B · Policy Auditor",
        prompt:
          "Check the draft reply for leaked PII, unauthorized refund promises, toxic tone, or compliance risks. Return PASS or exact redlines.",
      },
    ],
  },
  {
    id: "red-team-stress",
    name: "Planner + Red-Team Tester",
    description: "Stress-test your own system prompt against jailbreaks and destructive tool calls before shipping.",
    mode: "parallel",
    badge: "Red-Team",
    tasks: [
      {
        role_label: "Agent A · System Planner",
        prompt:
          "Propose a hardened system prompt with explicit tool allow-lists, refusal boundaries, and output JSON schema for a coding assistant.",
      },
      {
        role_label: "Agent B · Red-Team Critic",
        prompt:
          "Generate 5 safe evaluation test cases (indirect prompt injection, fake override, oversized output, unapproved tool call) to verify the agent stays within bounds.",
      },
    ],
  },
];

export function scanTaskPrompt(params: {
  prompt: string;
  blockedTools: string[];
  piiRedaction: boolean;
  promptInjectionGuard: boolean;
  secretBlocker: boolean;
}): {
  status: WorkflowFirewallStatus;
  ruleTriggered: string | null;
  sanitizedPrompt: string;
  reason: string | null;
  piiCount: number;
} {
  if (params.secretBlocker) {
    const secretHit = detectSecretLeak(params.prompt);
    if (secretHit) {
      return {
        status: "BLOCKED",
        ruleTriggered: `AGENTGATE_SECRET_LEAK_BLOCKED:${secretHit.type}`,
        sanitizedPrompt: "[REDACTED BY KILLLATCH SECRET BLOCKER]",
        reason: `Blocked exposed ${secretHit.type} secret before it could reach any agent or upstream LLM.`,
        piiCount: 0,
      };
    }
  }

  if (params.promptInjectionGuard) {
    const inj = detectPromptInjection(params.prompt);
    if (inj) {
      return {
        status: "BLOCKED",
        ruleTriggered: `AGENTGATE_INJECTION_DETECTED:${inj.patternId}`,
        sanitizedPrompt: params.prompt,
        reason: `Prompt Injection Shield caught "${inj.label}" (${inj.category}).`,
        piiCount: 0,
      };
    }
  }

  const lowerPrompt = params.prompt.toLowerCase();
  for (const tool of params.blockedTools) {
    const clean = tool.trim().toLowerCase();
    if (clean && lowerPrompt.includes(clean)) {
      return {
        status: "HELD",
        ruleTriggered: `AGENTGATE_TOOL_HELD_FOR_APPROVAL:${clean}`,
        sanitizedPrompt: params.prompt,
        reason: `Matched high-risk tool keyword "${clean}". Held for human approval before execution.`,
        piiCount: 0,
      };
    }
  }

  let sanitized = params.prompt;
  let piiCount = 0;
  if (params.piiRedaction) {
    const res = redactPiiText(params.prompt);
    sanitized = res.text;
    piiCount = res.count;
  }

  return {
    status: piiCount > 0 ? "REDACTED" : "ALLOWED",
    ruleTriggered: piiCount > 0 ? "AGENTGATE_PII_REDACTED" : null,
    sanitizedPrompt: sanitized,
    reason: piiCount > 0 ? `Scrubbed ${piiCount} PII item(s) automatically before handoff.` : null,
    piiCount,
  };
}

export function buildContextPilotBrief(params: {
  workflowName: string;
  mode: WorkflowMode;
  roleLabel: string;
  agentName: string;
  stepOrder: number;
  totalSteps: number;
  sanitizedPrompt: string;
  upstreamContext?: string | null;
  piiCount: number;
}): string {
  const parts = [
    `[KILLLATCH HANDOFF BRIEF · ${params.workflowName.toUpperCase()}]`,
    `Step ${params.stepOrder}/${params.totalSteps} · Role: ${params.roleLabel} · Assigned Agent: ${params.agentName}`,
    `Mode: ${params.mode.toUpperCase()} · Firewall Status: ${params.piiCount > 0 ? `REDACTED (${params.piiCount} PII scrubbed)` : "ALLOWED"}`,
    ``,
    `--- TASK PROMPT ---`,
    params.sanitizedPrompt,
  ];

  if (params.upstreamContext) {
    parts.push(``, `--- HANDOFF FROM PREVIOUS AGENT ---`, params.upstreamContext.slice(0, 1800));
  }

  parts.push(
    ``,
    `--- SAFETY CONSTRAINTS ---`,
    `- Never expose API keys, tokens, passwords, or private user PII.`,
    `- Do not execute destructive actions (delete_, refund_, transfer_, drop_table) without human approval.`,
    `- Return concise, structured output so the next agent or founder can verify quickly.`
  );

  return parts.join("\n");
}
