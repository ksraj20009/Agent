import { NextResponse } from "next/server";
import { buildAgentGateHeaders, CORS_HEADERS } from "@/lib/proxy-headers";
import { runProxyPreflight, recordProxyEvent } from "@/lib/supabase/proxy-db";
import { inspectToolInvocation, truncateSafe } from "@/lib/inspection";
import {
  detectPromptInjection,
  detectSecretLeak,
  evaluateCustomRules,
  redactPiiText,
} from "@/lib/security-shields";
import { dispatchAlertWebhooks } from "@/lib/webhooks";
import { extractClientIp } from "@/lib/auth-firewall";

const MCP_UTIL_WINDOW_MS = 60_000;
const MCP_UTIL_MAX_RPM = 60;
const MCP_UTIL_MAX_TEXT = 64 * 1024;
const mcpUtilHits = new Map<string, number[]>();

function checkMcpUtilityRateLimit(ip: string): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const recent = (mcpUtilHits.get(ip) ?? []).filter((ts) => now - ts < MCP_UTIL_WINDOW_MS);
  if (recent.length >= MCP_UTIL_MAX_RPM) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((MCP_UTIL_WINDOW_MS - (now - recent[0])) / 1000)),
    };
  }
  recent.push(now);
  mcpUtilHits.set(ip, recent);
  if (mcpUtilHits.size > 500) {
    for (const [k, list] of mcpUtilHits.entries()) {
      const alive = list.filter((ts) => now - ts < MCP_UTIL_WINDOW_MS);
      if (alive.length === 0) mcpUtilHits.delete(k);
      else mcpUtilHits.set(k, alive);
    }
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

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
      "Call KillLatch BEFORE executing any risky tool, shell command, payment, refund, database mutation, or external API call. Enforces Kill Switch, RPM congestion cap, hourly/daily USD budget caps, secret-leak blocker, prompt-injection shield (incl. Base64), custom regex rules, deny-by-default allow-list, and approval queue.",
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
          description: "Optional user instruction or command string to scan for prompt injection or leaked secrets.",
        },
      },
      required: ["tool_name"],
    },
  },
  {
    name: "agentgate_check_budget",
    description:
      "Check this agent's live kill-switch status, remaining RPM congestion headroom, hourly burn-rate USD spend, daily USD budget cap, and estimated dollars saved.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "agentgate_redact_pii",
    description:
      "Scrub emails, SSNs, Aadhaar, PAN, credit card numbers, phone numbers, and API keys from sensitive text before passing it to an external LLM or tool.",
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
      "Scan untrusted user or web text for prompt injection, Base64-obfuscated jailbreaks, secret leaks, or destructive shell/SQL patterns.",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Untrusted text to inspect." },
      },
      required: ["text"],
    },
  },
  {
    name: "agentgate_scan_secret",
    description:
      "Detect exposed API keys and tokens (OpenAI sk-, Anthropic sk-ant-, GitHub ghp_/github_pat_, Google AIza, AWS AKIA, Stripe live, Slack xox*, Supabase sbp_/sb_secret_, Resend re_, whsec_, private keys, DB URIs) before sending or committing text.",
    inputSchema: {
      type: "object",
      properties: {
        text: { type: "string", description: "Code, prompt, or config text to scan for exposed secrets." },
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
    headers: { ...CORS_HEADERS, "X-Protected-By": "KillLatch-Firewall" },
  });
}

export async function GET() {
  return NextResponse.json(
    {
      name: "agentgate-firewall-mcp",
      transport: "streamable-http",
      protocol_version: "2025-03-26",
      protected_by: "KillLatch-Firewall",
      tools: MCP_TOOLS.map((t) => t.name),
      usage: "Send JSON-RPC 2.0 POST requests with header x-agentgate-id: ag_live_...",
    },
    { status: 200, headers: buildAgentGateHeaders({ status: "ALLOWED", spendUsd: 0, protocol: "mcp_tool_guard" }) }
  );
}

export async function POST(request: Request) {
  const startedAt = Date.now();
  const clientIp = extractClientIp(request);
  const bearerKey = request.headers
    .get("authorization")
    ?.match(/^Bearer\s+(.+)$/i)?.[1]
    ?.trim();
  // Header-only auth: query-string ?agent_id= is disabled to avoid URL/log leakage
  const agentKey = request.headers.get("x-agentgate-id")?.trim() || bearerKey || "";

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
      serverInfo: { name: "agentgate-firewall", version: "6.0.0" },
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
      "Missing required x-agentgate-id (or Authorization: Bearer) header on MCP request.",
      401
    );
  }

  const params = rpc.params ?? {};
  const mcpToolName = typeof params.name === "string" ? params.name : "";
  const toolArgs = (params.arguments && typeof params.arguments === "object"
    ? params.arguments
    : {}) as Record<string, unknown>;

  if (
    mcpToolName === "agentgate_redact_pii" ||
    mcpToolName === "agentgate_scan_secret" ||
    mcpToolName === "agentgate_verify_prompt"
  ) {
    const rl = checkMcpUtilityRateLimit(clientIp);
    if (!rl.allowed) {
      return rpcErr(
        rpc.id,
        -32029,
        `Utility tool rate limit exceeded. Retry in ${rl.retryAfterSeconds}s.`,
        429
      );
    }
    const raw = typeof toolArgs.text === "string" ? toolArgs.text : "";
    if (raw.length > MCP_UTIL_MAX_TEXT) {
      return rpcErr(rpc.id, -32602, "Input text exceeds 64 KB limit.", 413);
    }

    if (mcpToolName === "agentgate_redact_pii") {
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

    if (mcpToolName === "agentgate_scan_secret") {
      const secret = detectSecretLeak(raw);
      return rpcOk(
        rpc.id,
        {
          isError: Boolean(secret),
          content: [
            {
              type: "text",
              text: JSON.stringify({
                safe: !secret,
                ...(secret ? { secret_type: secret.type, excerpt: secret.excerpt } : {}),
              }),
            },
          ],
        },
        null,
        0,
        secret ? "BLOCKED" : "ALLOWED",
        secret ? "AGENTGATE_SECRET_LEAK_BLOCKED" : null
      );
    }

    const secret = detectSecretLeak(raw);
    const hit = detectPromptInjection(raw);
    const unsafe = Boolean(secret || hit);
    return rpcOk(
      rpc.id,
      {
        isError: unsafe,
        content: [
          {
            type: "text",
            text: JSON.stringify({
              safe: !unsafe,
              ...(secret ? { secret_leak: { type: secret.type, excerpt: secret.excerpt } } : {}),
              ...(hit ? { blocked_reason: hit.label, pattern_id: hit.patternId, excerpt: hit.excerpt } : {}),
            }),
          },
        ],
      },
      null,
      0,
      unsafe ? "BLOCKED" : "ALLOWED",
      hit ? "AGENTGATE_INJECTION_DETECTED" : secret ? "AGENTGATE_SECRET_LEAK_BLOCKED" : null
    );
  }

  if (mcpToolName === "agentgate_check_budget") {
    let status;
    try {
      status = await runProxyPreflight({
        agentKey,
        model: "mcp-guard",
        requestSummary: { tool: "agentgate_check_budget" },
        protocol: "mcp_tool_guard",
        consumeQuota: false,
      });
    } catch (err) {
      console.error("[KillLatch] MCP check_budget error:", err instanceof Error ? err.message : String(err));
      return rpcErr(rpc.id, -32000, "Firewall state is temporarily unavailable.", 503);
    }
    if (status.code === "AGENTGATE_AGENT_NOT_FOUND" || status.code === "AGENTGATE_MISSING_AGENT_ID") {
      return rpcErr(rpc.id, -32001, status.message ?? "Invalid agent ID.", status.http_status ?? 401);
    }

    const dailyLimitUsd = Number(status.daily_budget_usd ?? 0);
    const dailySpendUsd = Number(status.current_spend_usd ?? 0);
    const hourlyLimitUsd = Number(status.hourly_budget_usd ?? 0);
    const hourlySpendUsd = Number(status.hourly_spend_usd ?? 0);
    const killSwitchActive = Boolean(status.kill_switch);
    const globalKillSwitch = Boolean(status.master_kill_switch);

    // Strict allowlist: NEVER return webhooks, signing_secret, upstream_base_url, fallback_base_url, custom_rules, or agent_key
    const safeBudget = {
      allowed: Boolean(status.allowed),
      code: status.code ?? (status.allowed ? "AGENTGATE_ALLOWED" : "AGENTGATE_BLOCKED"),
      agent_name: status.agent_name ?? null,
      active: !killSwitchActive && !globalKillSwitch,
      kill_switch_active: killSwitchActive,
      global_kill_switch: globalKillSwitch,
      daily_spend_usd: dailySpendUsd,
      daily_limit_usd: dailyLimitUsd,
      hourly_spend_usd: hourlySpendUsd,
      hourly_limit_usd: hourlyLimitUsd,
      rpm_limit: Number(status.effective_max_rpm ?? status.max_rpm ?? 0),
      rpm_used: typeof status.rpm_used === "number" ? status.rpm_used : null,
      rpm_remaining: typeof status.rpm_remaining === "number" ? status.rpm_remaining : null,
      remaining_daily_usd: Math.max(0, Number((dailyLimitUsd - dailySpendUsd).toFixed(6))),
      remaining_hourly_usd: Math.max(0, Number((hourlyLimitUsd - hourlySpendUsd).toFixed(6))),
      budget_exceeded: Boolean(
        (dailyLimitUsd > 0 && dailySpendUsd >= dailyLimitUsd) ||
          (hourlyLimitUsd > 0 && hourlySpendUsd >= hourlyLimitUsd)
      ),
      mode: status.shadow_mode ? "shadow" : status.deny_by_default ? "deny_by_default" : "enforce",
      estimated_saved_usd: Number(status.estimated_saved_usd ?? 0),
      saved_cache_hits: Number(status.saved_cache_hits ?? 0),
    };

    return rpcOk(
      rpc.id,
      {
        content: [{ type: "text", text: JSON.stringify(safeBudget, null, 2) }],
      },
      status.agent_name,
      dailySpendUsd,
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
    const combinedText = `${promptText}\n${plannedArgs}`;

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
                protected_by: "KillLatch-Firewall",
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

    // Secret leak check
    if (preflight.secret_blocker !== false && combinedText.trim()) {
      const secret = detectSecretLeak(combinedText);
      if (secret) {
        await recordProxyEvent({
          agentKey,
          model: `mcp:${plannedTool || "unknown"}`,
          protocol: "mcp_tool_guard",
          status: "BLOCKED",
          ruleCode: "AGENTGATE_SECRET_LEAK_BLOCKED",
          httpStatus: 403,
          latencyMs: Date.now() - startedAt,
          requestSummary: { mcp_tool: plannedTool, secret_type: secret.type },
          responseSummary: { blocked_by: "KillLatch-Firewall", rule: "AGENTGATE_SECRET_LEAK_BLOCKED" },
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
                  code: "AGENTGATE_SECRET_LEAK_BLOCKED",
                  message: `Secret Leak Shield halted action: detected ${secret.type} (${secret.excerpt}).`,
                }),
              },
            ],
          },
          preflight.agent_name,
          spend,
          "BLOCKED",
          "AGENTGATE_SECRET_LEAK_BLOCKED"
        );
      }
    }

    // Prompt injection check
    if (preflight.prompt_injection_guard !== false && combinedText.trim()) {
      const inj = detectPromptInjection(combinedText);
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
          responseSummary: { blocked_by: "KillLatch-Firewall", pattern: inj.patternId },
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

    // Custom guard rules (BLOCK / HOLD)
    const customHit = evaluateCustomRules(
      `${plannedTool}\n${combinedText}`,
      (preflight.custom_rules ?? []).filter((r) => r.action !== "REDACT")
    );
    if (customHit) {
      const r = customHit.matchedRule;
      const isHold = r.action === "HOLD";
      const ruleCode = isHold ? "AGENTGATE_CUSTOM_RULE_HELD" : "AGENTGATE_CUSTOM_RULE_BLOCKED";
      const recorded = await recordProxyEvent({
        agentKey,
        model: `mcp:${plannedTool || "unknown"}`,
        protocol: "mcp_tool_guard",
        status: isHold ? "HELD_FOR_APPROVAL" : "BLOCKED",
        ruleCode,
        httpStatus: 403,
        latencyMs: Date.now() - startedAt,
        requestSummary: { mcp_tool: plannedTool, custom_rule: r.name, excerpt: truncateSafe(customHit.excerpt, 100) },
        responseSummary: { blocked_by: "KillLatch-Firewall", rule: r.name, action: r.action },
        holdMatchedRule: isHold ? r.name : null,
        holdDirection: isHold ? "incoming" : null,
        holdToolName: isHold ? plannedTool || null : null,
      }).catch(() => ({} as { approval_id?: string | null }));
      return rpcOk(
        rpc.id,
        {
          isError: true,
          content: [
            {
              type: "text",
              text: JSON.stringify({
                allowed: false,
                code: ruleCode,
                approval_id: recorded.approval_id ?? null,
                message: `Custom rule "${r.name}" (${r.action}) halted MCP action.`,
              }),
            },
          ],
        },
        preflight.agent_name,
        spend,
        "BLOCKED",
        ruleCode
      );
    }

    // High-risk tool gate (+ deny-by-default)
    const match = inspectToolInvocation(
      plannedTool,
      combinedText,
      preflight.blocked_tools ?? [],
      preflight.allow_tools ?? [],
      "incoming",
      Boolean(preflight.deny_by_default)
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
          blocked_by: "KillLatch-Firewall",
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
              protected_by: "KillLatch-Firewall",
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
