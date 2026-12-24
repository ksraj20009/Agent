import { NextResponse } from "next/server";
import { buildAgentGateHeaders, CORS_HEADERS } from "@/lib/proxy-headers";
import { runProxyPreflight, recordProxyEvent } from "@/lib/supabase/proxy-db";
import { inspectToolInvocation, truncateSafe } from "@/lib/inspection";
import { detectPromptInjection, redactPiiText } from "@/lib/security-shields";
import { dispatchAlertWebhooks } from "@/lib/webhooks";

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

const MCP_TOOLS = [
  {
    name: "agentgate_check_action",
    description:
      "Call AgentGate BEFORE executing any risky tool, shell command, payment, refund, database mutation, or external API call. Enforces Kill Switch, RPM congestion cap, hourly/daily USD budget caps, prompt-injection shield, and blocked-tool approval queue.",
    inputSchema: {
      type: "object",
      properties: {
        tool_name: {
          type: "string",
          description: "Name of the action or tool the agent wants to run (e.g. refund_payment, delete_user, bash).",
        },
        arguments: {
          type: "object",
          description: "Optional structured parameters for the planned action.",
        },
        prompt_text: {
          type: "string",
          description: "Optional user instruction or command string to scan for prompt injection.",
        },
      },
      required: ["tool_name"],
    },
  },
  {
    name: "agentgate_check_budget",
    description:
      "Check this agent's live kill-switch status, remaining RPM congestion headroom, hourly burn-rate USD spend, and daily USD budget cap so the agent can throttle gracefully.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "agentgate_redact_pii",
    description:
      "Scrub emails, SSNs, credit card numbers, phone numbers, and API keys from sensitive text before passing it to an external LLM or tool.",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Text to sanitize." },
      },
      required: ["text"],
    },
  },
  {
    name: "agentgate_verify_prompt",
    description:
      "Scan untrusted user or web text for prompt injection, jailbreaks, secret exfiltration, or destructive shell/SQL patterns.",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Untrusted text to inspect." },
      },
      required: ["text"],
    },
  },
];

function rpcOk(
  id: string | number | null | undefined,
  result: unknown,
  agentName?: string | null,
  spend = 0,
  status: "ALLOWED" | "BLOCKED" = "ALLOWED",
  ruleCode?: string | null
) {
  const headers = buildAgentGateHeaders({
    status,
    spendUsd: spend,
    protocol: "mcp_tool_guard",
    agentName,
    ruleCode,
  });
  return NextResponse.json({ jsonrpc: "2.0", id: id ?? null, result }, { status: 200, headers });
}

function rpcErr(id: string | number | null | undefined, code: number, message: string, httpStatus = 400) {
  const headers = buildAgentGateHeaders({
    status: "BLOCKED",
    spendUsd: 0,
    protocol: "mcp_tool_guard",
  });
  return NextResponse.json(
    { jsonrpc: "2.0", id: id ?? null, error: { code, message } },
    { status: httpStatus, headers }
  );
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: { ...CORS_HEADERS, "X-Protected-By": "AgentGate-Firewall" },
  });
}

export async function GET() {
  return NextResponse.json(
    {
      name: "agentgate-firewall-mcp",
      transport: "streamable-http",
      protocol_version: "2025-03-26",
      protected_by: "AgentGate-Firewall",
      tools: MCP_TOOLS.map((t) => t.name),
      usage: "Send JSON-RPC 2.0 POST requests with header x-agentgate-id: ag_live_...",
    },
    { status: 200, headers: buildAgentGateHeaders({ status: "ALLOWED", spendUsd: 0, protocol: "mcp_tool_guard" }) }
  );
}

export async function POST(request: Request) {
  const startedAt = Date.now();
  const url = new URL(request.url);
  const agentKey =
    request.headers.get("x-agentgate-id")?.trim() ||
    url.searchParams.get("agent_id")?.trim() ||
    "";

  let rpc: JsonRpcRequest;
  try {
    rpc = (await request.json()) as JsonRpcRequest;
  } catch {
    return rpcErr(null, -32700, "Parse error: invalid JSON-RPC payload.");
  }

  const method = rpc.method ?? "";

  if (method === "initialize") {
    return rpcOk(rpc.id, {
      protocolVersion: "2025-03-26",
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: "agentgate-firewall", version: "2.0.0" },
    });
  }

  if (method === "notifications/initialized" || method === "ping") {
    return rpcOk(rpc.id, {});
  }

  if (method === "tools/list") {
    return rpcOk(rpc.id, { tools: MCP_TOOLS });
  }

  if (method !== "tools/call") {
    return rpcErr(rpc.id, -32601, `Method not found: ${method}`, 404);
  }

  if (!agentKey) {
    return rpcErr(
      rpc.id,
      -32001,
      "Missing x-agentgate-id header (or ?agent_id= query param) on MCP request.",
      401
    );
  }

  const params = rpc.params ?? {};
  const mcpToolName = typeof params.name === "string" ? params.name : "";
  const toolArgs = (params.arguments && typeof params.arguments === "object"
    ? params.arguments
    : {}) as Record<string, unknown>;

  if (mcpToolName === "agentgate_redact_pii") {
    const raw = typeof toolArgs.text === "string" ? toolArgs.text : "";
    const res = redactPiiText(raw);
    return rpcOk(rpc.id, {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            redacted_text: res.text,
            redacted_count: res.count,
            detected_types: res.types,
          }),
        },
      ],
    });
  }

  if (mcpToolName === "agentgate_verify_prompt") {
    const raw = typeof toolArgs.text === "string" ? toolArgs.text : "";
    const hit = detectPromptInjection(raw);
    return rpcOk(
      rpc.id,
      {
        isError: Boolean(hit),
        content: [
          {
            type: "text",
            text: JSON.stringify({
              safe: !hit,
              ...(hit ? { blocked_reason: hit.label, pattern_id: hit.patternId, excerpt: hit.excerpt } : {}),
            }),
          },
        ],
      },
      null,
      0,
      hit ? "BLOCKED" : "ALLOWED",
      hit ? "AGENTGATE_INJECTION_DETECTED" : null
    );
  }

  if (mcpToolName === "agentgate_check_budget") {
    const status = await runProxyPreflight({
      agentKey,
      model: "mcp-guard",
      requestSummary: { tool: "agentgate_check_budget" },
      protocol: "mcp_tool_guard",
      consumeQuota: false,
    });
    if (status.code === "AGENTGATE_AGENT_NOT_FOUND" || status.code === "AGENTGATE_MISSING_AGENT_ID") {
      return rpcErr(rpc.id, -32001, status.message ?? "Invalid agent ID.", status.http_status ?? 401);
    }
    return rpcOk(
      rpc.id,
      {
        content: [{ type: "text", text: JSON.stringify(status, null, 2) }],
      },
      status.agent_name,
      Number(status.current_spend_usd ?? 0),
      status.allowed ? "ALLOWED" : "BLOCKED"
    );
  }

  if (mcpToolName === "agentgate_check_action") {
    const plannedTool = typeof toolArgs.tool_name === "string" ? toolArgs.tool_name.trim() : "";
    const plannedArgs =
      toolArgs.arguments && typeof toolArgs.arguments === "object"
        ? JSON.stringify(toolArgs.arguments)
        : "";
    const promptText = typeof toolArgs.prompt_text === "string" ? toolArgs.prompt_text : "";

    const preflight = await runProxyPreflight({
      agentKey,
      model: `mcp:${plannedTool || "unknown"}`,
      requestSummary: {
        mcp_tool: plannedTool,
        arguments_preview: truncateSafe(plannedArgs, 200),
        prompt_preview: truncateSafe(promptText, 200),
      },
      protocol: "mcp_tool_guard",
      consumeQuota: true,
    });

    const spend = Number(preflight.current_spend_usd ?? 0);

    if (!preflight.allowed) {
      const code = preflight.code ?? "AGENTGATE_BLOCKED";
      void dispatchAlertWebhooks(preflight.webhooks, {
        event: code,
        agentName: preflight.agent_name ?? "Agent",
        protocol: "mcp_tool_guard",
        message: preflight.message ?? "Blocked via MCP Guard",
        spendUsd: spend,
        httpStatus: preflight.http_status ?? 403,
        timestamp: new Date().toISOString(),
      });
      return rpcOk(
        rpc.id,
        {
          isError: true,
          content: [
            {
              type: "text",
              text: JSON.stringify({
                allowed: false,
                code,
                protected_by: "AgentGate-Firewall",
                message: preflight.message,
                rpm_remaining: preflight.rpm_remaining ?? 0,
              }),
            },
          ],
        },
        preflight.agent_name,
        spend,
        "BLOCKED",
        code
      );
    }

    // Prompt injection check
    if (preflight.prompt_injection_guard !== false && (promptText || plannedArgs)) {
      const inj = detectPromptInjection(`${promptText}\n${plannedArgs}`);
      if (inj) {
        await recordProxyEvent({
          agentKey,
          model: `mcp:${plannedTool || "unknown"}`,
          protocol: "mcp_tool_guard",
          status: "BLOCKED",
          ruleCode: "AGENTGATE_INJECTION_DETECTED",
          httpStatus: 403,
          latencyMs: Date.now() - startedAt,
          requestSummary: { mcp_tool: plannedTool, injection_label: inj.label },
          responseSummary: { blocked_by: "AgentGate-Firewall", pattern: inj.patternId },
        }).catch(() => {});
        return rpcOk(
          rpc.id,
          {
            isError: true,
            content: [
              {
                type: "text",
                text: JSON.stringify({
                  allowed: false,
                  code: "AGENTGATE_INJECTION_DETECTED",
                  message: `Prompt Injection Shield halted action: ${inj.label}.`,
                }),
              },
            ],
          },
          preflight.agent_name,
          spend,
          "BLOCKED",
          "AGENTGATE_INJECTION_DETECTED"
        );
      }
    }

    // High-risk tool gate
    const match = inspectToolInvocation(
      plannedTool,
      `${plannedArgs}\n${promptText}`,
      preflight.blocked_tools ?? [],
      preflight.allow_tools ?? [],
      "incoming"
    );

    if (match) {
      const recorded = await recordProxyEvent({
        agentKey,
        model: `mcp:${plannedTool || "unknown"}`,
        protocol: "mcp_tool_guard",
        status: "HELD_FOR_APPROVAL",
        ruleCode: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
        httpStatus: 403,
        latencyMs: Date.now() - startedAt,
        requestSummary: {
          mcp_tool: plannedTool,
          arguments_preview: truncateSafe(plannedArgs, 200),
          matched_rule: match.matchedRule,
          reason: match.reason,
        },
        responseSummary: {
          blocked_by: "AgentGate-Firewall",
          rule: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
        },
        holdMatchedRule: match.matchedRule,
        holdDirection: "incoming",
        holdToolName: match.toolName,
      }).catch(() => ({} as { approval_id?: string | null }));

      void dispatchAlertWebhooks(preflight.webhooks, {
        event: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
        agentName: preflight.agent_name ?? "Agent",
        protocol: "mcp_tool_guard",
        message: match.reason,
        spendUsd: spend,
        httpStatus: 403,
        timestamp: new Date().toISOString(),
      });

      return rpcOk(
        rpc.id,
        {
          isError: true,
          content: [
            {
              type: "text",
              text: JSON.stringify({
                allowed: false,
                code: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
                approval_id: recorded.approval_id ?? null,
                matched_rule: match.matchedRule,
                message: `${match.reason} Held in Pending Approvals queue.`,
              }),
            },
          ],
        },
        preflight.agent_name,
        spend,
        "BLOCKED",
        "AGENTGATE_TOOL_HELD_FOR_APPROVAL"
      );
    }

    await recordProxyEvent({
      agentKey,
      model: `mcp:${plannedTool || "unknown"}`,
      protocol: "mcp_tool_guard",
      status: "ALLOWED",
      httpStatus: 200,
      latencyMs: Date.now() - startedAt,
      requestSummary: { mcp_tool: plannedTool, arguments_preview: truncateSafe(plannedArgs, 200) },
      responseSummary: { decision: "ALLOWED", rpm_remaining: preflight.rpm_remaining },
    }).catch(() => {});

    return rpcOk(
      rpc.id,
      {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              allowed: true,
              protected_by: "AgentGate-Firewall",
              tool_name: plannedTool,
              rpm_remaining: preflight.rpm_remaining,
              spend_usd: spend,
              daily_budget_usd: Number(preflight.daily_budget_usd ?? 0),
            }),
          },
        ],
      },
      preflight.agent_name,
      spend
    );
  }

  return rpcErr(rpc.id, -32602, `Unknown MCP tool: ${mcpToolName}`, 400);
}
