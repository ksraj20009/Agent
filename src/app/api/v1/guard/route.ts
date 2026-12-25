import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { buildAgentGateHeaders, buildBlockedResponse, CORS_HEADERS } from "@/lib/proxy-headers";
import { runProxyPreflight, recordProxyEvent } from "@/lib/supabase/proxy-db";
import { inspectToolInvocation, truncateSafe } from "@/lib/inspection";
import { detectPromptInjection, redactPiiText } from "@/lib/security-shields";
import { dispatchAlertWebhooks } from "@/lib/webhooks";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: { ...CORS_HEADERS, "X-Protected-By": "AgentWall-Firewall" },
  });
}

/**
 * Universal REST pre-execution firewall for ANY agent framework
 * (LangGraph, CrewAI, AutoGen, n8n, Zapier, Make, Python, Go, Rust, etc.)
 */
export async function POST(request: Request) {
  const startedAt = Date.now();
  const requestId = `ag_grd_${randomUUID().replace(/-/g, "").slice(0, 12)}`;
  const agentKey = request.headers.get("x-agentgate-id")?.trim() ?? "";

  if (!agentKey) {
    return buildBlockedResponse({
      httpStatus: 401,
      code: "AGENTGATE_MISSING_AGENT_ID",
      protocol: "rest_guard",
      message: "Missing required x-agentgate-id header.",
      spendUsd: 0,
      latencyMs: Date.now() - startedAt,
      requestId,
    });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return buildBlockedResponse({
      httpStatus: 400,
      code: "AGENTGATE_INVALID_JSON",
      protocol: "rest_guard",
      message: "Invalid JSON payload.",
      spendUsd: 0,
      latencyMs: Date.now() - startedAt,
      requestId,
    });
  }

  const toolName = typeof body.tool_name === "string" ? body.tool_name.trim() : "action";
  const contentText = typeof body.content === "string" ? body.content : "";
  const argsText = body.arguments ? JSON.stringify(body.arguments) : "";
  const estCost = Number(body.estimated_cost_usd ?? 0);
  const safeCost = Number.isFinite(estCost) && estCost > 0 ? Math.min(estCost, 1000) : 0;

  const preflight = await runProxyPreflight({
    agentKey,
    model: `guard:${toolName}`,
    requestSummary: {
      tool_name: toolName,
      content_preview: truncateSafe(contentText, 200),
      arguments_preview: truncateSafe(argsText, 200),
    },
    protocol: "rest_guard",
    consumeQuota: true,
  });

  const spend = Number(preflight.current_spend_usd ?? 0);
  const hourlySpend = Number(preflight.hourly_spend_usd ?? 0);
  const rlLimit = preflight.effective_max_rpm ?? preflight.max_rpm;
  const rlRem = preflight.rpm_remaining;

  if (!preflight.allowed) {
    const code = preflight.code ?? "AGENTGATE_BLOCKED";
    void dispatchAlertWebhooks(preflight.webhooks, {
      event: code,
      agentName: preflight.agent_name ?? "Agent",
      protocol: "rest_guard",
      message: preflight.message ?? "Blocked by REST Guard",
      spendUsd: spend,
      httpStatus: preflight.http_status ?? 403,
      timestamp: new Date().toISOString(),
    });
    return buildBlockedResponse({
      httpStatus: preflight.http_status ?? 403,
      code,
      protocol: "rest_guard",
      message: preflight.message ?? "Action blocked by AgentWall.",
      spendUsd: spend,
      hourlySpendUsd: hourlySpend,
      agentName: preflight.agent_name,
      latencyMs: Date.now() - startedAt,
      requestId,
      retryAfterSeconds: preflight.retry_after_seconds,
      rateLimitLimit: rlLimit,
      rateLimitRemaining: rlRem,
    });
  }

  // Prompt injection check
  if (preflight.prompt_injection_guard !== false && (contentText || argsText)) {
    const inj = detectPromptInjection(`${contentText}\n${argsText}`);
    if (inj) {
      await recordProxyEvent({
        agentKey,
        model: `guard:${toolName}`,
        protocol: "rest_guard",
        status: "BLOCKED",
        ruleCode: "AGENTGATE_INJECTION_DETECTED",
        httpStatus: 403,
        latencyMs: Date.now() - startedAt,
        requestSummary: { tool_name: toolName, injection_label: inj.label },
        responseSummary: { blocked_by: "AgentWall-Firewall", pattern: inj.patternId },
      }).catch(() => {});

      void dispatchAlertWebhooks(preflight.webhooks, {
        event: "AGENTGATE_INJECTION_DETECTED",
        agentName: preflight.agent_name ?? "Agent",
        protocol: "rest_guard",
        message: inj.label,
        spendUsd: spend,
        httpStatus: 403,
        timestamp: new Date().toISOString(),
      });

      return buildBlockedResponse({
        httpStatus: 403,
        code: "AGENTGATE_INJECTION_DETECTED",
        protocol: "rest_guard",
        message: `Blocked by Prompt Injection Shield: ${inj.label}.`,
        spendUsd: spend,
        hourlySpendUsd: hourlySpend,
        agentName: preflight.agent_name,
        latencyMs: Date.now() - startedAt,
        requestId,
        rateLimitLimit: rlLimit,
        rateLimitRemaining: rlRem,
      });
    }
  }

  // Tool & keyword gate
  const match = inspectToolInvocation(
    toolName,
    `${argsText}\n${contentText}`,
    preflight.blocked_tools ?? [],
    preflight.allow_tools ?? [],
    "incoming"
  );

  if (match) {
    const recorded = await recordProxyEvent({
      agentKey,
      model: `guard:${toolName}`,
      protocol: "rest_guard",
      status: "HELD_FOR_APPROVAL",
      ruleCode: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
      httpStatus: 403,
      latencyMs: Date.now() - startedAt,
      requestSummary: {
        tool_name: toolName,
        matched_rule: match.matchedRule,
        reason: match.reason,
        arguments_preview: truncateSafe(argsText, 200),
      },
      responseSummary: { blocked_by: "AgentWall-Firewall", rule: "AGENTGATE_TOOL_HELD_FOR_APPROVAL" },
      holdMatchedRule: match.matchedRule,
      holdDirection: "incoming",
      holdToolName: match.toolName,
    }).catch(() => ({} as { approval_id?: string | null }));

    void dispatchAlertWebhooks(preflight.webhooks, {
      event: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
      agentName: preflight.agent_name ?? "Agent",
      protocol: "rest_guard",
      message: match.reason,
      spendUsd: spend,
      httpStatus: 403,
      timestamp: new Date().toISOString(),
    });

    return buildBlockedResponse({
      httpStatus: 403,
      code: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
      protocol: "rest_guard",
      message: `${match.reason} Action held for approval.`,
      spendUsd: spend,
      hourlySpendUsd: hourlySpend,
      agentName: preflight.agent_name,
      latencyMs: Date.now() - startedAt,
      requestId,
      rateLimitLimit: rlLimit,
      rateLimitRemaining: rlRem,
      details: { approval_id: recorded.approval_id ?? null, matched_rule: match.matchedRule },
    });
  }

  // Optional PII scrub output returned to caller
  const scrubbed = preflight.pii_redaction ? redactPiiText(contentText) : null;

  const recorded = await recordProxyEvent({
    agentKey,
    model: `guard:${toolName}`,
    protocol: "rest_guard",
    status: "ALLOWED",
    httpStatus: 200,
    estimatedCostUsd: safeCost,
    latencyMs: Date.now() - startedAt,
    requestSummary: {
      tool_name: toolName,
      content_preview: truncateSafe(scrubbed ? scrubbed.text : contentText, 200),
      ...(scrubbed && scrubbed.count > 0 ? { pii_redacted: scrubbed.count } : {}),
    },
    responseSummary: { decision: "ALLOWED" },
  }).catch(() => ({ current_spend_usd: spend + safeCost }));

  const updatedSpend = Number(recorded.current_spend_usd ?? spend + safeCost);

  return NextResponse.json(
    {
      allowed: true,
      protected_by: "AgentWall-Firewall",
      protocol: "rest_guard",
      agent_name: preflight.agent_name,
      tool_name: toolName,
      spend_usd: Number(updatedSpend.toFixed(6)),
      rpm_remaining: rlRem ?? 0,
      ...(scrubbed ? { sanitized_content: scrubbed.text, pii_redacted_count: scrubbed.count } : {}),
    },
    {
      status: 200,
      headers: buildAgentGateHeaders({
        status: "ALLOWED",
        spendUsd: updatedSpend,
        hourlySpendUsd: hourlySpend + safeCost,
        protocol: "rest_guard",
        agentName: preflight.agent_name,
        latencyMs: Date.now() - startedAt,
        requestId,
        rateLimitLimit: rlLimit,
        rateLimitRemaining: rlRem,
        piiRedactedCount: scrubbed?.count,
      }),
    }
  );
}
