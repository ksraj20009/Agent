import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import {
  buildAgentGateHeaders,
  buildBlockedResponse,
  CORS_HEADERS,
} from "@/lib/proxy-headers";
import { runProxyPreflight, recordProxyEvent } from "@/lib/supabase/proxy-db";
import { resolveChatCompletionsEndpoint } from "@/lib/providers";
import { estimateCostUsd, estimateTokensFromText } from "@/lib/pricing";
import {
  buildRequestSummary,
  buildResponseSummary,
  findBlockedKeywordInText,
  inspectIncomingPayload,
  inspectOutgoingPayload,
  redactSecrets,
  truncateSafe,
} from "@/lib/inspection";

export const maxDuration = 60;

const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MB

function extractBearerKey(headers: Headers): string | null {
  const auth = headers.get("authorization");
  if (auth) {
    const match = auth.match(/^Bearer\s+(.+)$/i);
    if (match && match[1].trim().length > 0) {
      return match[1].trim();
    }
  }
  const fallback = headers.get("x-api-key");
  if (fallback && fallback.trim().length > 0) {
    return fallback.trim();
  }
  return null;
}

function extractUsageTokens(
  json: Record<string, unknown>,
  requestText: string,
  responseText: string
): { promptTokens: number; completionTokens: number; totalTokens: number } {
  const usage = json.usage as
    | {
        prompt_tokens?: unknown;
        completion_tokens?: unknown;
        total_tokens?: unknown;
      }
    | undefined;

  const p = Number(usage?.prompt_tokens);
  const c = Number(usage?.completion_tokens);
  const t = Number(usage?.total_tokens);

  if (Number.isFinite(p) || Number.isFinite(c)) {
    const promptTokens = Number.isFinite(p) && p >= 0 ? Math.round(p) : 0;
    const completionTokens = Number.isFinite(c) && c >= 0 ? Math.round(c) : 0;
    const totalTokens =
      Number.isFinite(t) && t > 0 ? Math.round(t) : promptTokens + completionTokens;
    return { promptTokens, completionTokens, totalTokens };
  }

  const promptTokens = estimateTokensFromText(requestText);
  const completionTokens = estimateTokensFromText(responseText);
  return {
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
  };
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      ...CORS_HEADERS,
      "X-Protected-By": "AgentGate-Firewall",
    },
  });
}

export async function POST(request: Request) {
  const startedAt = Date.now();
  const requestId = `ag_req_${randomUUID().replace(/-/g, "").slice(0, 12)}`;

  const agentKey = request.headers.get("x-agentgate-id")?.trim() ?? "";
  if (!agentKey) {
    return buildBlockedResponse({
      httpStatus: 401,
      code: "AGENTGATE_MISSING_AGENT_ID",
      message:
        "Missing required x-agentgate-id header. Copy your agent snippet from the AgentGate dashboard.",
      spendUsd: 0,
      latencyMs: Date.now() - startedAt,
      requestId,
    });
  }

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return buildBlockedResponse({
      httpStatus: 413,
      code: "AGENTGATE_PAYLOAD_TOO_LARGE",
      message: "Request body exceeds AgentGate's 2 MB limit.",
      spendUsd: 0,
      latencyMs: Date.now() - startedAt,
      requestId,
    });
  }

  let rawBodyText: string;
  try {
    rawBodyText = await request.text();
  } catch {
    return buildBlockedResponse({
      httpStatus: 400,
      code: "AGENTGATE_INVALID_BODY",
      message: "Unable to read request body.",
      spendUsd: 0,
      latencyMs: Date.now() - startedAt,
      requestId,
    });
  }

  if (Buffer.byteLength(rawBodyText, "utf8") > MAX_BODY_BYTES) {
    return buildBlockedResponse({
      httpStatus: 413,
      code: "AGENTGATE_PAYLOAD_TOO_LARGE",
      message: "Request body exceeds AgentGate's 2 MB limit.",
      spendUsd: 0,
      latencyMs: Date.now() - startedAt,
      requestId,
    });
  }

  let body: Record<string, unknown>;
  try {
    const parsed = JSON.parse(rawBodyText);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Expected JSON object");
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return buildBlockedResponse({
      httpStatus: 400,
      code: "AGENTGATE_INVALID_JSON",
      message: "Request body must be a valid OpenAI-compatible JSON object.",
      spendUsd: 0,
      latencyMs: Date.now() - startedAt,
      requestId,
    });
  }

  const requestedModel =
    typeof body.model === "string" && body.model.trim().length > 0
      ? body.model.trim()
      : null;
  const isStream = Boolean(body.stream);
  const redactedReqSummary = buildRequestSummary(body);

  // Step a, b, c: Kill Switch, Atomic Rate/Loop Limiter, Hard Daily Budget Cap
  let preflight;
  try {
    preflight = await runProxyPreflight({
      agentKey,
      model: requestedModel,
      requestSummary: redactedReqSummary,
    });
  } catch (err) {
    return buildBlockedResponse({
      httpStatus: 503,
      code: "AGENTGATE_CONTROL_PLANE_ERROR",
      message:
        err instanceof Error
          ? redactSecrets(err.message)
          : "Unable to reach AgentGate firewall state.",
      spendUsd: 0,
      latencyMs: Date.now() - startedAt,
      requestId,
    });
  }

  const currentSpend = Number(preflight.current_spend_usd ?? 0);
  const activeModel = requestedModel ?? preflight.default_model ?? "gpt-4o-mini";

  if (!preflight.allowed) {
    return buildBlockedResponse({
      httpStatus: preflight.http_status ?? 403,
      code: preflight.code ?? "AGENTGATE_BLOCKED",
      message: preflight.message ?? "Request blocked by AgentGate Firewall.",
      spendUsd: currentSpend,
      agentName: preflight.agent_name,
      latencyMs: Date.now() - startedAt,
      requestId,
      retryAfterSeconds: preflight.retry_after_seconds,
      details: {
        ...(preflight.kill_scope ? { scope: preflight.kill_scope } : {}),
        ...(typeof preflight.rpm_used === "number"
          ? { rpm_used: preflight.rpm_used, max_rpm: preflight.max_rpm }
          : {}),
        ...(typeof preflight.daily_budget_usd === "number"
          ? { daily_budget_usd: Number(preflight.daily_budget_usd) }
          : {}),
      },
    });
  }

  const blockedTools = Array.isArray(preflight.blocked_tools)
    ? preflight.blocked_tools
    : [];

  // Step d (incoming): Inspect tool calls, forced tool_choice, and message content
  const incomingMatch = inspectIncomingPayload(body, blockedTools);
  if (incomingMatch) {
    const heldSummary = buildRequestSummary(body, incomingMatch);
    let recorded;
    try {
      recorded = await recordProxyEvent({
        agentKey,
        model: activeModel,
        status: "HELD_FOR_APPROVAL",
        ruleCode: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
        httpStatus: 403,
        latencyMs: Date.now() - startedAt,
        requestSummary: heldSummary,
        responseSummary: {
          blocked_by: "AgentGate-Firewall",
          rule: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
          matched_rule: incomingMatch.matchedRule,
          direction: "incoming",
          tool_name: incomingMatch.toolName,
          reason: incomingMatch.reason,
        },
        holdMatchedRule: incomingMatch.matchedRule,
        holdDirection: "incoming",
        holdToolName: incomingMatch.toolName,
      });
    } catch {
      recorded = {};
    }

    return buildBlockedResponse({
      httpStatus: 403,
      code: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
      message: `${incomingMatch.reason} Action held in Pending Approvals for human review.`,
      spendUsd: Number(recorded.current_spend_usd ?? currentSpend),
      agentName: preflight.agent_name,
      latencyMs: Date.now() - startedAt,
      requestId,
      details: {
        approval_id: recorded.approval_id ?? null,
        matched_rule: incomingMatch.matchedRule,
        direction: "incoming",
        tool_name: incomingMatch.toolName,
      },
    });
  }

  // Extract BYOK API key (never persisted, never logged)
  const upstreamApiKey = extractBearerKey(request.headers);
  if (!upstreamApiKey) {
    return buildBlockedResponse({
      httpStatus: 401,
      code: "AGENTGATE_MISSING_UPSTREAM_KEY",
      message:
        "Missing upstream LLM API key in Authorization: Bearer <key> header. AgentGate is BYOK and never stores your key.",
      spendUsd: currentSpend,
      agentName: preflight.agent_name,
      latencyMs: Date.now() - startedAt,
      requestId,
    });
  }

  // Resolve and SSRF-check upstream endpoint
  const provider = preflight.provider ?? "openai";
  const resolved = resolveChatCompletionsEndpoint(
    provider,
    preflight.upstream_base_url ?? null
  );
  if (!resolved.ok) {
    return buildBlockedResponse({
      httpStatus: 400,
      code: "AGENTGATE_INVALID_UPSTREAM_URL",
      message: resolved.error,
      spendUsd: currentSpend,
      agentName: preflight.agent_name,
      latencyMs: Date.now() - startedAt,
      requestId,
    });
  }

  const outboundBody = JSON.stringify({
    ...body,
    model: activeModel,
  });

  // Forward upstream (zero redirect following, strict timeout)
  let upstreamRes: Response;
  try {
    const forwardHeaders: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${upstreamApiKey}`,
    };
    if (provider === "openrouter") {
      forwardHeaders["X-Title"] = "AgentGate Firewall Proxy";
    }

    upstreamRes = await fetch(resolved.endpoint, {
      method: "POST",
      headers: forwardHeaders,
      body: outboundBody,
      redirect: "manual",
      signal: AbortSignal.timeout(55_000),
    });
  } catch (err) {
    const latencyMs = Date.now() - startedAt;
    const message =
      err instanceof Error ? truncateSafe(err.message, 200) : "Upstream fetch failed";

    await recordProxyEvent({
      agentKey,
      model: activeModel,
      status: "UPSTREAM_ERROR",
      ruleCode: "AGENTGATE_UPSTREAM_ERROR",
      httpStatus: 502,
      latencyMs,
      requestSummary: redactedReqSummary,
      responseSummary: { error: message },
    }).catch(() => {});

    return buildBlockedResponse({
      httpStatus: 502,
      code: "AGENTGATE_UPSTREAM_ERROR",
      message: `Failed to reach upstream provider (${provider}): ${message}`,
      spendUsd: currentSpend,
      agentName: preflight.agent_name,
      latencyMs,
      requestId,
    });
  }

  if (upstreamRes.status >= 300 && upstreamRes.status < 400) {
    const latencyMs = Date.now() - startedAt;
    await recordProxyEvent({
      agentKey,
      model: activeModel,
      status: "UPSTREAM_ERROR",
      ruleCode: "AGENTGATE_UPSTREAM_REDIRECT_BLOCKED",
      httpStatus: 502,
      latencyMs,
      requestSummary: redactedReqSummary,
      responseSummary: { error: "Upstream returned redirect; blocked for SSRF safety." },
    }).catch(() => {});

    return buildBlockedResponse({
      httpStatus: 502,
      code: "AGENTGATE_UPSTREAM_REDIRECT_BLOCKED",
      message: "Upstream provider returned a redirect, which AgentGate blocks for security.",
      spendUsd: currentSpend,
      agentName: preflight.agent_name,
      latencyMs,
      requestId,
    });
  }

  const contentType = upstreamRes.headers.get("content-type") ?? "";

  // Handle upstream non-2xx error
  if (!upstreamRes.ok) {
    const latencyMs = Date.now() - startedAt;
    const errText = await upstreamRes.text().catch(() => "");
    const safePreview = truncateSafe(errText, 500);

    await recordProxyEvent({
      agentKey,
      model: activeModel,
      status: "UPSTREAM_ERROR",
      ruleCode: `UPSTREAM_HTTP_${upstreamRes.status}`,
      httpStatus: upstreamRes.status,
      latencyMs,
      requestSummary: redactedReqSummary,
      responseSummary: { status: upstreamRes.status, preview: safePreview },
    }).catch(() => {});

    const headers = buildAgentGateHeaders({
      status: "ALLOWED",
      spendUsd: currentSpend,
      agentName: preflight.agent_name,
      latencyMs,
      requestId,
    });
    headers.set("Content-Type", contentType || "application/json");

    return new NextResponse(redactSecrets(errText), {
      status: upstreamRes.status,
      headers,
    });
  }

  // Handle Streaming SSE responses with live outgoing inspection
  if (isStream && contentType.includes("text/event-stream") && upstreamRes.body) {
    const reader = upstreamRes.body.getReader();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();

    let sseBuffer = "";
    let accumulatedText = "";
    let accumulatedToolText = "";
    let held = false;
    let streamPromptTokens = 0;
    let streamCompletionTokens = 0;
    let streamTotalTokens = 0;

    const stream = new ReadableStream({
      async pull(controller) {
        if (held) {
          controller.close();
          return;
        }
        try {
          const { done, value } = await reader.read();
          if (done) {
            const latencyMs = Date.now() - startedAt;
            const pTokens =
              streamPromptTokens > 0
                ? streamPromptTokens
                : estimateTokensFromText(rawBodyText);
            const cTokens =
              streamCompletionTokens > 0
                ? streamCompletionTokens
                : estimateTokensFromText(accumulatedText + accumulatedToolText);
            const tTokens =
              streamTotalTokens > 0 ? streamTotalTokens : pTokens + cTokens;
            const costUsd = estimateCostUsd(activeModel, pTokens, cTokens);

            await recordProxyEvent({
              agentKey,
              model: activeModel,
              status: "ALLOWED",
              httpStatus: upstreamRes.status,
              promptTokens: pTokens,
              completionTokens: cTokens,
              totalTokens: tTokens,
              estimatedCostUsd: costUsd,
              latencyMs,
              requestSummary: redactedReqSummary,
              responseSummary: {
                stream: true,
                preview: truncateSafe(accumulatedText, 280),
              },
            }).catch(() => {});

            controller.close();
            return;
          }

          const chunkText = decoder.decode(value, { stream: true });
          sseBuffer += chunkText;
          const lines = sseBuffer.split(/\r?\n/);
          sseBuffer = lines.pop() ?? "";

          for (const line of lines) {
            if (!line.startsWith("data:")) continue;
            const payload = line.slice(5).trim();
            if (!payload || payload === "[DONE]") continue;
            try {
              const parsed = JSON.parse(payload) as {
                usage?: {
                  prompt_tokens?: number;
                  completion_tokens?: number;
                  total_tokens?: number;
                };
                choices?: Array<{
                  delta?: {
                    content?: string;
                    tool_calls?: Array<{
                      function?: { name?: string; arguments?: string };
                    }>;
                  };
                }>;
              };

              if (parsed.usage) {
                if (typeof parsed.usage.prompt_tokens === "number") {
                  streamPromptTokens = parsed.usage.prompt_tokens;
                }
                if (typeof parsed.usage.completion_tokens === "number") {
                  streamCompletionTokens = parsed.usage.completion_tokens;
                }
                if (typeof parsed.usage.total_tokens === "number") {
                  streamTotalTokens = parsed.usage.total_tokens;
                }
              }

              const delta = parsed.choices?.[0]?.delta;
              if (typeof delta?.content === "string") {
                accumulatedText += delta.content;
              }
              if (Array.isArray(delta?.tool_calls)) {
                for (const tc of delta.tool_calls) {
                  if (typeof tc.function?.name === "string") {
                    accumulatedToolText += ` ${tc.function.name}`;
                  }
                  if (typeof tc.function?.arguments === "string") {
                    accumulatedToolText += tc.function.arguments;
                  }
                }
              }
            } catch {
              // ignore non-JSON SSE keepalives
            }
          }

          const outgoingHit =
            findBlockedKeywordInText(accumulatedToolText, blockedTools) ??
            findBlockedKeywordInText(accumulatedText, blockedTools);

          if (outgoingHit) {
            held = true;
            await reader.cancel().catch(() => {});

            const latencyMs = Date.now() - startedAt;
            const pTokens = estimateTokensFromText(rawBodyText);
            const cTokens = estimateTokensFromText(accumulatedText + accumulatedToolText);
            const costUsd = estimateCostUsd(activeModel, pTokens, cTokens);

            const recorded = await recordProxyEvent({
              agentKey,
              model: activeModel,
              status: "HELD_FOR_APPROVAL",
              ruleCode: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
              httpStatus: 403,
              promptTokens: pTokens,
              completionTokens: cTokens,
              totalTokens: pTokens + cTokens,
              estimatedCostUsd: costUsd,
              latencyMs,
              requestSummary: {
                ...redactedReqSummary,
                matched_rule: outgoingHit.rule,
                matched_direction: "outgoing",
                matched_tool: outgoingHit.toolName,
              },
              responseSummary: {
                blocked_by: "AgentGate-Firewall",
                rule: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
                stream_aborted: true,
                preview: truncateSafe(accumulatedText, 240),
              },
              holdMatchedRule: outgoingHit.rule,
              holdDirection: "outgoing",
              holdToolName: outgoingHit.toolName,
            }).catch(() => ({} as { approval_id?: string | null }));

            const sseError = JSON.stringify({
              error: {
                message: `Stream halted by AgentGate: outgoing output matched blocked rule "${outgoingHit.rule}".`,
                type: "agentgate_firewall_error",
                code: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
                protected_by: "AgentGate-Firewall",
                status: "BLOCKED",
                approval_id: recorded.approval_id ?? null,
              },
            });
            controller.enqueue(encoder.encode(`data: ${sseError}\n\ndata: [DONE]\n\n`));
            controller.close();
            return;
          }

          controller.enqueue(value);
        } catch (err) {
          controller.error(err);
        }
      },
      async cancel() {
        await reader.cancel().catch(() => {});
      },
    });

    const headers = buildAgentGateHeaders({
      status: "ALLOWED",
      spendUsd: currentSpend,
      agentName: preflight.agent_name,
      latencyMs: Date.now() - startedAt,
      requestId,
    });
    headers.set("Content-Type", "text/event-stream; charset=utf-8");

    return new NextResponse(stream, { status: upstreamRes.status, headers });
  }

  // Non-streaming JSON response
  const rawResponseText = await upstreamRes.text();
  let responseJson: Record<string, unknown>;
  try {
    responseJson = JSON.parse(rawResponseText) as Record<string, unknown>;
  } catch {
    const latencyMs = Date.now() - startedAt;
    const headers = buildAgentGateHeaders({
      status: "ALLOWED",
      spendUsd: currentSpend,
      agentName: preflight.agent_name,
      latencyMs,
      requestId,
    });
    headers.set("Content-Type", contentType || "text/plain");
    return new NextResponse(redactSecrets(rawResponseText), {
      status: upstreamRes.status,
      headers,
    });
  }

  const latencyMs = Date.now() - startedAt;
  const responseModel =
    typeof responseJson.model === "string" && responseJson.model.trim()
      ? responseJson.model.trim()
      : activeModel;

  const { promptTokens, completionTokens, totalTokens } = extractUsageTokens(
    responseJson,
    rawBodyText,
    rawResponseText
  );
  const costUsd = estimateCostUsd(responseModel, promptTokens, completionTokens);

  // Step d (outgoing): Inspect upstream tool_calls & content
  const outgoingMatch = inspectOutgoingPayload(responseJson, blockedTools);
  if (outgoingMatch) {
    const recorded = await recordProxyEvent({
      agentKey,
      model: responseModel,
      status: "HELD_FOR_APPROVAL",
      ruleCode: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
      httpStatus: 403,
      promptTokens,
      completionTokens,
      totalTokens,
      estimatedCostUsd: costUsd,
      latencyMs,
      requestSummary: {
        ...redactedReqSummary,
        matched_rule: outgoingMatch.matchedRule,
        matched_direction: "outgoing",
        matched_tool: outgoingMatch.toolName,
        reason: outgoingMatch.reason,
      },
      responseSummary: {
        ...buildResponseSummary(responseJson),
        blocked_by: "AgentGate-Firewall",
        rule: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
      },
      holdMatchedRule: outgoingMatch.matchedRule,
      holdDirection: "outgoing",
      holdToolName: outgoingMatch.toolName,
    }).catch(() => ({} as { approval_id?: string | null; current_spend_usd?: number }));

    return buildBlockedResponse({
      httpStatus: 403,
      code: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
      message: `${outgoingMatch.reason} Execution halted and queued in Pending Approvals.`,
      spendUsd: Number(recorded.current_spend_usd ?? currentSpend + costUsd),
      agentName: preflight.agent_name,
      latencyMs,
      requestId,
      details: {
        approval_id: recorded.approval_id ?? null,
        matched_rule: outgoingMatch.matchedRule,
        direction: "outgoing",
        tool_name: outgoingMatch.toolName,
      },
    });
  }

  // Record ALLOWED request and update cumulative spend atomically
  let updatedSpend = currentSpend + costUsd;
  try {
    const recorded = await recordProxyEvent({
      agentKey,
      model: responseModel,
      status: "ALLOWED",
      httpStatus: upstreamRes.status,
      promptTokens,
      completionTokens,
      totalTokens,
      estimatedCostUsd: costUsd,
      latencyMs,
      requestSummary: redactedReqSummary,
      responseSummary: buildResponseSummary(responseJson),
    });
    if (typeof recorded.current_spend_usd === "number") {
      updatedSpend = recorded.current_spend_usd;
    } else if (recorded.current_spend_usd !== undefined) {
      updatedSpend = Number(recorded.current_spend_usd);
    }
  } catch {
    // Do not break a completed LLM call if logging encounters a transient error
  }

  const headers = buildAgentGateHeaders({
    status: "ALLOWED",
    spendUsd: updatedSpend,
    agentName: preflight.agent_name,
    latencyMs,
    requestId,
  });

  return NextResponse.json(responseJson, {
    status: upstreamRes.status,
    headers,
  });
}
