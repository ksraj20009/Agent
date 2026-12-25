import { NextResponse } from "next/server";
import { createHash, randomUUID } from "crypto";
import type { ProtocolId, ProviderId } from "./types";
import {
  buildAgentGateHeaders,
  buildBlockedResponse,
} from "./proxy-headers";
import {
  runProxyPreflight,
  recordProxyEvent,
  getCachedResponse,
  setCachedResponse,
} from "./supabase/proxy-db";
import { estimateCostUsd, estimateTokensFromText } from "./pricing";
import {
  buildRequestSummary,
  buildResponseSummary,
  extractAllTextForShield,
  findBlockedKeywordInText,
  inspectIncomingPayload,
  inspectOutgoingPayload,
  redactSecrets,
  truncateSafe,
} from "./inspection";
import {
  applyCustomRedactRules,
  detectPromptInjection,
  detectSecretLeak,
  evaluateCustomRules,
  redactPiiDeep,
} from "./security-shields";
import { dispatchAlertWebhooks } from "./webhooks";
import { assertSafeResolvedUrl } from "./ssrf-server";

const MAX_BODY_BYTES = 2 * 1024 * 1024; // 2 MB

function injectSystemAffixes(
  protocol: ProtocolId,
  body: Record<string, unknown>,
  prefix?: string,
  suffix?: string
): Record<string, unknown> {
  const pre = prefix?.trim() ?? "";
  const suf = suffix?.trim() ?? "";
  if (!pre && !suf) return body;
  const out = { ...body };
  if (protocol === "openai_chat" && Array.isArray(out.messages)) {
    const msgs = [...out.messages];
    if (pre) {
      msgs.unshift({ role: "system", content: pre });
    }
    if (suf) {
      msgs.push({ role: "system", content: suf });
    }
    out.messages = msgs;
  } else if (protocol === "anthropic_messages") {
    const existing = typeof out.system === "string" ? out.system : "";
    out.system = [pre, existing, suf].filter(Boolean).join("\n\n");
  }
  return out;
}

function buildCacheKey(protocol: ProtocolId, model: string, body: Record<string, unknown>): string {
  const material = JSON.stringify({
    protocol,
    model,
    messages: body.messages ?? body.input ?? body.contents ?? body.prompt ?? null,
    system: body.system ?? body.instructions ?? null,
    tools: body.tools ?? null,
  });
  return createHash("sha256").update(material).digest("hex");
}

function extractUniversalUsage(
  json: Record<string, unknown>,
  rawReq: string,
  rawRes: string
): { promptTokens: number; completionTokens: number; totalTokens: number } {
  // OpenAI Chat / Anthropic / OpenAI Responses
  const usage = json.usage as
    | {
        prompt_tokens?: unknown;
        completion_tokens?: unknown;
        total_tokens?: unknown;
        input_tokens?: unknown;
        output_tokens?: unknown;
      }
    | undefined;

  if (usage) {
    const p = Number(usage.prompt_tokens ?? usage.input_tokens);
    const c = Number(usage.completion_tokens ?? usage.output_tokens);
    const t = Number(usage.total_tokens);
    if (Number.isFinite(p) || Number.isFinite(c)) {
      const promptTokens = Number.isFinite(p) && p >= 0 ? Math.round(p) : 0;
      const completionTokens = Number.isFinite(c) && c >= 0 ? Math.round(c) : 0;
      const totalTokens =
        Number.isFinite(t) && t > 0 ? Math.round(t) : promptTokens + completionTokens;
      return { promptTokens, completionTokens, totalTokens };
    }
  }

  // Google Gemini usageMetadata
  const meta = json.usageMetadata as
    | {
        promptTokenCount?: unknown;
        candidatesTokenCount?: unknown;
        totalTokenCount?: unknown;
      }
    | undefined;
  if (meta) {
    const p = Number(meta.promptTokenCount);
    const c = Number(meta.candidatesTokenCount);
    const t = Number(meta.totalTokenCount);
    if (Number.isFinite(p) || Number.isFinite(c)) {
      const promptTokens = Number.isFinite(p) && p >= 0 ? Math.round(p) : 0;
      const completionTokens = Number.isFinite(c) && c >= 0 ? Math.round(c) : 0;
      const totalTokens =
        Number.isFinite(t) && t > 0 ? Math.round(t) : promptTokens + completionTokens;
      return { promptTokens, completionTokens, totalTokens };
    }
  }

  const promptTokens = estimateTokensFromText(rawReq);
  const completionTokens = estimateTokensFromText(rawRes);
  return {
    promptTokens,
    completionTokens,
    totalTokens: promptTokens + completionTokens,
  };
}

function clampMaxTokens(
  protocol: ProtocolId,
  body: Record<string, unknown>,
  cap: number | null | undefined
): Record<string, unknown> {
  if (!cap || cap < 16) return body;
  const out = { ...body };

  if (protocol === "openai_chat") {
    const cur = Number(out.max_completion_tokens ?? out.max_tokens);
    if (!Number.isFinite(cur) || cur > cap) {
      if ("max_completion_tokens" in out) out.max_completion_tokens = cap;
      else out.max_tokens = cap;
    }
  } else if (protocol === "openai_responses") {
    const cur = Number(out.max_output_tokens);
    if (!Number.isFinite(cur) || cur > cap) {
      out.max_output_tokens = cap;
    }
  } else if (protocol === "anthropic_messages") {
    const cur = Number(out.max_tokens);
    if (!Number.isFinite(cur) || cur > cap) {
      out.max_tokens = cap;
    }
  } else if (protocol === "gemini_generate") {
    const cfg = (out.generationConfig && typeof out.generationConfig === "object"
      ? { ...(out.generationConfig as Record<string, unknown>) }
      : {}) as Record<string, unknown>;
    const cur = Number(cfg.maxOutputTokens);
    if (!Number.isFinite(cur) || cur > cap) {
      cfg.maxOutputTokens = cap;
      out.generationConfig = cfg;
    }
  }
  return out;
}

export async function handleUniversalLlmProxy(params: {
  request: Request;
  protocol: ProtocolId;
  modelOverride?: string | null;
  resolveUpstream: (provider: ProviderId, customBaseUrl: string | null) => { ok: true; endpoint: string } | { ok: false; error: string };
  extractAuth: (request: Request) => { headers: Record<string, string>; queryAppend?: string } | null;
}): Promise<NextResponse> {
  const { request, protocol } = params;
  const startedAt = Date.now();
  const requestId = `ag_req_${randomUUID().replace(/-/g, "").slice(0, 12)}`;

  const agentKey = request.headers.get("x-agentgate-id")?.trim() ?? "";
  if (!agentKey) {
    return buildBlockedResponse({
      httpStatus: 401,
      code: "AGENTGATE_MISSING_AGENT_ID",
      protocol,
      message: "Missing required x-agentgate-id header. Copy your integration snippet from KillLatch.",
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
      protocol,
      message: "Request body exceeds KillLatch's 2 MB limit.",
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
      protocol,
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
      protocol,
      message: "Request body exceeds KillLatch's 2 MB limit.",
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
      protocol,
      message: "Request body must be a valid JSON object.",
      spendUsd: 0,
      latencyMs: Date.now() - startedAt,
      requestId,
    });
  }

  const requestedModel =
    params.modelOverride ||
    (typeof body.model === "string" && body.model.trim().length > 0
      ? body.model.trim()
      : null);
  const isStream = Boolean(body.stream) || request.url.includes("streamGenerateContent");
  const redactedReqSummary = buildRequestSummary(body);

  // Step a, b, c1, c2: Kill switch, Congestion/RPM limiter, Hourly Burn-Rate cap, Daily USD cap
  let preflight;
  try {
    preflight = await runProxyPreflight({
      agentKey,
      model: requestedModel,
      requestSummary: redactedReqSummary,
      protocol,
      consumeQuota: true,
    });
  } catch (err) {
    return buildBlockedResponse({
      httpStatus: 503,
      code: "AGENTGATE_CONTROL_PLANE_ERROR",
      protocol,
      message: err instanceof Error ? redactSecrets(err.message) : "Unable to reach firewall state.",
      spendUsd: 0,
      latencyMs: Date.now() - startedAt,
      requestId,
    });
  }

  const currentSpend = Number(preflight.current_spend_usd ?? 0);
  const hourlySpend = Number(preflight.hourly_spend_usd ?? 0);
  const savedUsd = Number(preflight.estimated_saved_usd ?? 0);
  const dailyBudget = Number(preflight.daily_budget_usd ?? 0);
  const shadowMode = Boolean(preflight.shadow_mode);
  let activeModel = requestedModel ?? preflight.default_model ?? "gpt-4o-mini";
  const rateLimitLimit = preflight.effective_max_rpm ?? preflight.max_rpm;
  const rateLimitRemaining = preflight.rpm_remaining;

  // Automatic Model Downgrade at 80% of daily budget
  let modelDowngraded = false;
  if (
    preflight.downgrade_model &&
    dailyBudget > 0 &&
    currentSpend >= dailyBudget * 0.8 &&
    activeModel !== preflight.downgrade_model
  ) {
    activeModel = preflight.downgrade_model;
    modelDowngraded = true;
  }

  let shadowTriggeredRule: string | null = null;

  if (!preflight.allowed) {
    const code = preflight.code ?? "AGENTGATE_BLOCKED";
    const msg = preflight.message ?? "Request blocked by KillLatch Firewall.";

    void dispatchAlertWebhooks(preflight.webhooks, {
      event: code,
      agentName: preflight.agent_name ?? "Unknown Agent",
      protocol,
      message: msg,
      spendUsd: currentSpend,
      httpStatus: preflight.http_status ?? 403,
      timestamp: new Date().toISOString(),
    });

    return buildBlockedResponse({
      httpStatus: preflight.http_status ?? 403,
      code,
      protocol,
      message: msg,
      spendUsd: currentSpend,
      savedUsd,
      hourlySpendUsd: hourlySpend,
      agentName: preflight.agent_name,
      latencyMs: Date.now() - startedAt,
      requestId,
      retryAfterSeconds: preflight.retry_after_seconds,
      rateLimitLimit,
      rateLimitRemaining,
      details: {
        ...(preflight.kill_scope ? { scope: preflight.kill_scope } : {}),
        ...(typeof preflight.rpm_used === "number"
          ? { rpm_used: preflight.rpm_used, max_rpm: preflight.effective_max_rpm ?? preflight.max_rpm }
          : {}),
        ...(preflight.hourly_budget_usd !== undefined
          ? { hourly_budget_usd: Number(preflight.hourly_budget_usd), hourly_spend_usd: hourlySpend }
          : {}),
        ...(preflight.daily_budget_usd !== undefined
          ? { daily_budget_usd: dailyBudget }
          : {}),
      },
    });
  }

  const blockedTools = Array.isArray(preflight.blocked_tools) ? preflight.blocked_tools : [];
  const allowTools = Array.isArray(preflight.allow_tools) ? preflight.allow_tools : [];
  const customRules = Array.isArray(preflight.custom_rules) ? preflight.custom_rules : [];
  const denyByDefault = Boolean(preflight.deny_by_default);
  const shieldText = extractAllTextForShield(body);

  // Step d0: API Key & Secret Leak Blocker
  if (preflight.secret_blocker !== false) {
    const secretHit = detectSecretLeak(shieldText);
    if (secretHit) {
      if (shadowMode) {
        shadowTriggeredRule = `AGENTGATE_SECRET_LEAK_BLOCKED:${secretHit.type}`;
      } else {
        await recordProxyEvent({
          agentKey,
          model: activeModel,
          protocol,
          status: "BLOCKED",
          ruleCode: "AGENTGATE_SECRET_LEAK_BLOCKED",
          httpStatus: 403,
          latencyMs: Date.now() - startedAt,
          requestSummary: { ...redactedReqSummary, secret_type: secretHit.type, excerpt: secretHit.excerpt },
          responseSummary: { blocked_by: "KillLatch-Firewall", rule: "AGENTGATE_SECRET_LEAK_BLOCKED", secret_type: secretHit.type },
        }).catch(() => {});

        void dispatchAlertWebhooks(preflight.webhooks, {
          event: "AGENTGATE_SECRET_LEAK_BLOCKED",
          agentName: preflight.agent_name ?? "Agent",
          protocol,
          message: `Secret leak blocked (${secretHit.type}: ${secretHit.excerpt})`,
          spendUsd: currentSpend,
          httpStatus: 403,
          timestamp: new Date().toISOString(),
        });

        return buildBlockedResponse({
          httpStatus: 403,
          code: "AGENTGATE_SECRET_LEAK_BLOCKED",
          protocol,
          message: `Blocked by Secret Leak Shield: detected exposed ${secretHit.type} (${secretHit.excerpt}). Never send raw API keys in prompts.`,
          spendUsd: currentSpend,
          savedUsd: savedUsd + 0.012,
          hourlySpendUsd: hourlySpend,
          agentName: preflight.agent_name,
          latencyMs: Date.now() - startedAt,
          requestId,
          rateLimitLimit,
          rateLimitRemaining,
          details: { secret_type: secretHit.type, excerpt: secretHit.excerpt },
        });
      }
    }
  }

  // Step d1: Prompt Injection, SQLi, Shell & Base64 Exfiltration Shield
  if (preflight.prompt_injection_guard !== false) {
    const injection = detectPromptInjection(shieldText);
    if (injection) {
      if (shadowMode) {
        shadowTriggeredRule = `AGENTGATE_INJECTION_DETECTED:${injection.patternId}`;
      } else {
        const summary = {
          ...redactedReqSummary,
          injection_pattern: injection.patternId,
          injection_label: injection.label,
          excerpt: truncateSafe(injection.excerpt, 120),
        };
        await recordProxyEvent({
          agentKey,
          model: activeModel,
          protocol,
          status: "BLOCKED",
          ruleCode: "AGENTGATE_INJECTION_DETECTED",
          httpStatus: 403,
          latencyMs: Date.now() - startedAt,
          requestSummary: summary,
          responseSummary: {
            blocked_by: "KillLatch-Firewall",
            rule: "AGENTGATE_INJECTION_DETECTED",
            pattern: injection.patternId,
            label: injection.label,
          },
        }).catch(() => {});

        void dispatchAlertWebhooks(preflight.webhooks, {
          event: "AGENTGATE_INJECTION_DETECTED",
          agentName: preflight.agent_name ?? "Agent",
          protocol,
          message: `${injection.label}: "${injection.excerpt}"`,
          spendUsd: currentSpend,
          httpStatus: 403,
          timestamp: new Date().toISOString(),
        });

        return buildBlockedResponse({
          httpStatus: 403,
          code: "AGENTGATE_INJECTION_DETECTED",
          protocol,
          message: `Blocked by Prompt Injection Shield: ${injection.label}.`,
          spendUsd: currentSpend,
          savedUsd: savedUsd + 0.012,
          hourlySpendUsd: hourlySpend,
          agentName: preflight.agent_name,
          latencyMs: Date.now() - startedAt,
          requestId,
          rateLimitLimit,
          rateLimitRemaining,
          details: { pattern: injection.patternId, label: injection.label },
        });
      }
    }
  }

  // Step d1b: User-defined Custom Guard Rules (BLOCK / HOLD)
  const customRuleHit = evaluateCustomRules(
    shieldText,
    customRules.filter((r) => r.action !== "REDACT")
  );
  if (customRuleHit) {
    const r = customRuleHit.matchedRule;
    if (shadowMode) {
      shadowTriggeredRule = `CUSTOM_RULE:${r.name}`;
    } else if (r.action === "HOLD") {
      const recorded = await recordProxyEvent({
        agentKey,
        model: activeModel,
        protocol,
        status: "HELD_FOR_APPROVAL",
        ruleCode: "AGENTGATE_CUSTOM_RULE_HELD",
        httpStatus: 403,
        latencyMs: Date.now() - startedAt,
        requestSummary: { ...redactedReqSummary, custom_rule: r.name, excerpt: truncateSafe(customRuleHit.excerpt, 100) },
        responseSummary: { blocked_by: "KillLatch-Firewall", rule: r.name, action: "HOLD" },
        holdMatchedRule: r.name,
        holdDirection: "incoming",
        holdToolName: null,
      }).catch(() => ({} as { approval_id?: string | null; current_spend_usd?: number }));

      return buildBlockedResponse({
        httpStatus: 403,
        code: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
        protocol,
        message: `Held by custom rule "${r.name}" for human approval.`,
        spendUsd: Number(recorded.current_spend_usd ?? currentSpend),
        savedUsd: savedUsd + 0.012,
        hourlySpendUsd: hourlySpend,
        agentName: preflight.agent_name,
        latencyMs: Date.now() - startedAt,
        requestId,
        rateLimitLimit,
        rateLimitRemaining,
        details: { approval_id: recorded.approval_id ?? null, custom_rule: r.name },
      });
    } else {
      await recordProxyEvent({
        agentKey,
        model: activeModel,
        protocol,
        status: "BLOCKED",
        ruleCode: "AGENTGATE_CUSTOM_RULE_BLOCKED",
        httpStatus: 403,
        latencyMs: Date.now() - startedAt,
        requestSummary: { ...redactedReqSummary, custom_rule: r.name, excerpt: truncateSafe(customRuleHit.excerpt, 100) },
        responseSummary: { blocked_by: "KillLatch-Firewall", rule: r.name, action: "BLOCK" },
      }).catch(() => {});

      return buildBlockedResponse({
        httpStatus: 403,
        code: "AGENTGATE_CUSTOM_RULE_BLOCKED",
        protocol,
        message: `Blocked by custom guard rule "${r.name}".`,
        spendUsd: currentSpend,
        savedUsd: savedUsd + 0.012,
        hourlySpendUsd: hourlySpend,
        agentName: preflight.agent_name,
        latencyMs: Date.now() - startedAt,
        requestId,
        rateLimitLimit,
        rateLimitRemaining,
        details: { custom_rule: r.name },
      });
    }
  }

  // Step d2: Incoming High-Risk Tool & Keyword Gate (+ Deny-by-Default mode)
  const incomingMatch = inspectIncomingPayload(body, blockedTools, allowTools, denyByDefault);
  if (incomingMatch) {
    if (shadowMode) {
      shadowTriggeredRule = `AGENTGATE_TOOL_HELD_FOR_APPROVAL:${incomingMatch.matchedRule}`;
    } else {
      const heldSummary = buildRequestSummary(body, incomingMatch);
      const recorded = await recordProxyEvent({
        agentKey,
        model: activeModel,
        protocol,
        status: "HELD_FOR_APPROVAL",
        ruleCode: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
        httpStatus: 403,
        latencyMs: Date.now() - startedAt,
        requestSummary: heldSummary,
        responseSummary: {
          blocked_by: "KillLatch-Firewall",
          rule: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
          matched_rule: incomingMatch.matchedRule,
          direction: "incoming",
          tool_name: incomingMatch.toolName,
          reason: incomingMatch.reason,
        },
        holdMatchedRule: incomingMatch.matchedRule,
        holdDirection: "incoming",
        holdToolName: incomingMatch.toolName,
      }).catch(() => ({} as { approval_id?: string | null; current_spend_usd?: number }));

      void dispatchAlertWebhooks(preflight.webhooks, {
        event: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
        agentName: preflight.agent_name ?? "Agent",
        protocol,
        message: incomingMatch.reason,
        spendUsd: Number(recorded.current_spend_usd ?? currentSpend),
        httpStatus: 403,
        timestamp: new Date().toISOString(),
      });

      return buildBlockedResponse({
        httpStatus: 403,
        code: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
        protocol,
        message: `${incomingMatch.reason} Action held in Pending Approvals for human review.`,
        spendUsd: Number(recorded.current_spend_usd ?? currentSpend),
        savedUsd: savedUsd + 0.012,
        hourlySpendUsd: hourlySpend,
        agentName: preflight.agent_name,
        latencyMs: Date.now() - startedAt,
        requestId,
        rateLimitLimit,
        rateLimitRemaining,
        details: {
          approval_id: recorded.approval_id ?? null,
          matched_rule: incomingMatch.matchedRule,
          direction: "incoming",
          tool_name: incomingMatch.toolName,
        },
      });
    }
  }

  // Extract BYOK upstream auth (never stored, never logged)
  const upstreamAuth = params.extractAuth(request);
  if (!upstreamAuth) {
    return buildBlockedResponse({
      httpStatus: 401,
      code: "AGENTGATE_MISSING_UPSTREAM_KEY",
      protocol,
      message:
        "Missing upstream LLM API key header. KillLatch is BYOK and never stores your API key.",
      spendUsd: currentSpend,
      savedUsd,
      hourlySpendUsd: hourlySpend,
      agentName: preflight.agent_name,
      latencyMs: Date.now() - startedAt,
      requestId,
      rateLimitLimit,
      rateLimitRemaining,
    });
  }

  const provider = preflight.provider ?? "openai";
  const resolved = params.resolveUpstream(provider, preflight.upstream_base_url ?? null);
  if (!resolved.ok) {
    return buildBlockedResponse({
      httpStatus: 400,
      code: "AGENTGATE_INVALID_UPSTREAM_URL",
      protocol,
      message: resolved.error,
      spendUsd: currentSpend,
      savedUsd,
      hourlySpendUsd: hourlySpend,
      agentName: preflight.agent_name,
      latencyMs: Date.now() - startedAt,
      requestId,
      rateLimitLimit,
      rateLimitRemaining,
    });
  }

  // Step e: Optional PII Redaction + Custom Redact Rules + System Affixes + max_tokens cap
  let outboundPayload: Record<string, unknown> =
    protocol === "gemini_generate" ? body : { ...body, model: activeModel };
  let piiRedactedCount = 0;

  if (preflight.pii_redaction) {
    const scrubbed = redactPiiDeep(outboundPayload);
    outboundPayload = scrubbed.value;
    piiRedactedCount = scrubbed.count;
  }

  outboundPayload = applyCustomRedactRules(outboundPayload, customRules);
  outboundPayload = injectSystemAffixes(
    protocol,
    outboundPayload,
    preflight.system_prompt_prefix,
    preflight.system_prompt_suffix
  );
  outboundPayload = clampMaxTokens(protocol, outboundPayload, preflight.max_tokens_per_request);

  // Step e2: Exact Response Cache check (saves 100% tokens & cost on identical deterministic prompts)
  const reqTemp = Number(body.temperature ?? 0);
  const canUseCache =
    Boolean(preflight.response_cache_enabled) &&
    !isStream &&
    (!Number.isFinite(reqTemp) || reqTemp <= 0.2);
  const cacheKey = canUseCache ? buildCacheKey(protocol, activeModel, outboundPayload) : "";
  let cacheStatus: "HIT" | "MISS" | "BYPASS" = canUseCache ? "MISS" : "BYPASS";

  if (canUseCache && cacheKey) {
    const cached = await getCachedResponse({ agentKey, cacheKey });
    if (cached.hit && cached.response_json) {
      const savedDelta = Number(cached.saved_usd ?? 0);
      const totalSaved = Number(cached.total_saved_usd ?? savedUsd + savedDelta);
      const latencyMs = Math.max(1, Date.now() - startedAt);
      await recordProxyEvent({
        agentKey,
        model: cached.model ?? activeModel,
        protocol,
        status: "CACHED",
        ruleCode: "AGENTGATE_CACHE_HIT",
        httpStatus: 200,
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        estimatedCostUsd: 0,
        latencyMs,
        requestSummary: { ...redactedReqSummary, cache: "HIT", saved_usd: savedDelta },
        responseSummary: { cache: "HIT", preview: truncateSafe(JSON.stringify(cached.response_json), 220) },
      }).catch(() => {});

      const cacheHeaders = buildAgentGateHeaders({
        status: "CACHED",
        spendUsd: currentSpend,
        savedUsd: totalSaved,
        hourlySpendUsd: hourlySpend,
        protocol,
        agentName: preflight.agent_name,
        latencyMs,
        requestId,
        rateLimitLimit,
        rateLimitRemaining,
        piiRedactedCount,
        cacheStatus: "HIT",
        shadowBlocked: shadowTriggeredRule,
      });
      return NextResponse.json(cached.response_json, { status: 200, headers: cacheHeaders });
    }
  }

  const outboundBody = JSON.stringify(outboundPayload);
  const targetUrl = upstreamAuth.queryAppend
    ? `${resolved.endpoint}${resolved.endpoint.includes("?") ? "&" : "?"}${upstreamAuth.queryAppend}`
    : resolved.endpoint;

  const forwardHeaders: Record<string, string> = {
    "Content-Type": "application/json",
    ...upstreamAuth.headers,
  };
  if (provider === "openrouter") {
    forwardHeaders["X-Title"] = "KillLatch Firewall Proxy";
  }

  const targetCheck = await assertSafeResolvedUrl(targetUrl);
  if (!targetCheck.ok) {
    return buildBlockedResponse({
      httpStatus: 400,
      code: "AGENTGATE_SSRF_BLOCKED",
      protocol,
      message: targetCheck.error,
      spendUsd: currentSpend,
    });
  }

  let upstreamRes: Response | null = null;
  let lastFetchError: string | null = null;
  let fallbackUsed = false;

  try {
    upstreamRes = await fetch(targetUrl, {
      method: "POST",
      headers: forwardHeaders,
      body: outboundBody,
      redirect: "manual",
      signal: AbortSignal.timeout(55_000),
    });
  } catch (err) {
    lastFetchError = err instanceof Error ? truncateSafe(err.message, 200) : "Upstream fetch failed";
  }

  // Step f: Automatic Fallback Routing on network error, 429, or 5xx.
  // Security (H3): Never forward primary provider BYOK API keys to a different
  // third-party provider or custom fallback host.
  const sameProviderFallback =
    preflight.fallback_provider === provider &&
    (!preflight.fallback_base_url || preflight.fallback_base_url === preflight.upstream_base_url);
  const shouldFallback =
    Boolean(preflight.fallback_provider) &&
    sameProviderFallback &&
    (!upstreamRes || upstreamRes.status === 429 || upstreamRes.status >= 500);

  if (shouldFallback && preflight.fallback_provider) {
    const fbResolved = params.resolveUpstream(
      preflight.fallback_provider,
      preflight.fallback_base_url ?? null
    );
    if (fbResolved.ok) {
      const fbModel = preflight.fallback_model || activeModel;
      const fbPayload =
        protocol === "gemini_generate"
          ? outboundPayload
          : { ...outboundPayload, model: fbModel };
      const fbUrl = upstreamAuth.queryAppend
        ? `${fbResolved.endpoint}${fbResolved.endpoint.includes("?") ? "&" : "?"}${upstreamAuth.queryAppend}`
        : fbResolved.endpoint;
      const fbCheck = await assertSafeResolvedUrl(fbUrl);
      if (fbCheck.ok) {
        try {
          const fbRes = await fetch(fbUrl, {
            method: "POST",
            headers: forwardHeaders,
            body: JSON.stringify(fbPayload),
            redirect: "manual",
            signal: AbortSignal.timeout(45_000),
          });
          if (fbRes.ok || !upstreamRes) {
            upstreamRes = fbRes;
            activeModel = fbModel;
            fallbackUsed = true;
            lastFetchError = null;
          }
        } catch (fbErr) {
          if (!upstreamRes) {
            lastFetchError = fbErr instanceof Error ? truncateSafe(fbErr.message, 200) : "Fallback fetch failed";
          }
        }
      }
    }
  }

  if (!upstreamRes) {
    const latencyMs = Date.now() - startedAt;
    const message = lastFetchError ?? "Upstream fetch failed";

    await recordProxyEvent({
      agentKey,
      model: activeModel,
      protocol,
      status: "UPSTREAM_ERROR",
      ruleCode: "AGENTGATE_UPSTREAM_ERROR",
      httpStatus: 502,
      latencyMs,
      requestSummary: redactedReqSummary,
      responseSummary: { error: message, fallback_attempted: shouldFallback },
    }).catch(() => {});

    return buildBlockedResponse({
      httpStatus: 502,
      code: "AGENTGATE_UPSTREAM_ERROR",
      protocol,
      message: `Failed to reach upstream provider (${provider}): ${message}`,
      spendUsd: currentSpend,
      savedUsd,
      hourlySpendUsd: hourlySpend,
      agentName: preflight.agent_name,
      latencyMs,
      requestId,
      rateLimitLimit,
      rateLimitRemaining,
    });
  }

  if (upstreamRes.status >= 300 && upstreamRes.status < 400) {
    const latencyMs = Date.now() - startedAt;
    await recordProxyEvent({
      agentKey,
      model: activeModel,
      protocol,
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
      protocol,
      message: "Upstream returned a redirect, which KillLatch blocks for security.",
      spendUsd: currentSpend,
      savedUsd,
      hourlySpendUsd: hourlySpend,
      agentName: preflight.agent_name,
      latencyMs,
      requestId,
    });
  }

  const finalUpstreamStatus = upstreamRes.status;
  const contentType = upstreamRes.headers.get("content-type") ?? "";

  if (!upstreamRes.ok) {
    const latencyMs = Date.now() - startedAt;
    const errText = await upstreamRes.text().catch(() => "");
    await recordProxyEvent({
      agentKey,
      model: activeModel,
      protocol,
      status: "UPSTREAM_ERROR",
      ruleCode: `UPSTREAM_HTTP_${finalUpstreamStatus}`,
      httpStatus: finalUpstreamStatus,
      latencyMs,
      requestSummary: redactedReqSummary,
      responseSummary: { status: finalUpstreamStatus, preview: truncateSafe(errText, 500) },
    }).catch(() => {});

    const headers = buildAgentGateHeaders({
      status: "ALLOWED",
      spendUsd: currentSpend,
      savedUsd,
      hourlySpendUsd: hourlySpend,
      protocol,
      agentName: preflight.agent_name,
      latencyMs,
      requestId,
      rateLimitLimit,
      rateLimitRemaining,
      piiRedactedCount,
      fallbackUsed,
    });
    headers.set("Content-Type", contentType || "application/json");
    return new NextResponse(redactSecrets(errText), { status: finalUpstreamStatus, headers });
  }

  // Streaming SSE pass-through with live outgoing inspection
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
            const pTokens = streamPromptTokens > 0 ? streamPromptTokens : estimateTokensFromText(outboundBody);
            const cTokens =
              streamCompletionTokens > 0
                ? streamCompletionTokens
                : estimateTokensFromText(accumulatedText + accumulatedToolText);
            const costUsd = estimateCostUsd(
              activeModel,
              pTokens,
              cTokens,
              preflight.custom_input_price_per_1m,
              preflight.custom_output_price_per_1m
            );

            await recordProxyEvent({
              agentKey,
              model: activeModel,
              protocol,
              status: "ALLOWED",
              httpStatus: finalUpstreamStatus,
              promptTokens: pTokens,
              completionTokens: cTokens,
              totalTokens: pTokens + cTokens,
              estimatedCostUsd: costUsd,
              latencyMs,
              requestSummary: { ...redactedReqSummary, pii_redacted: piiRedactedCount },
              responseSummary: { stream: true, preview: truncateSafe(accumulatedText, 280) },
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
              const parsed = JSON.parse(payload) as Record<string, unknown>;
              const usage = parsed.usage as { prompt_tokens?: number; completion_tokens?: number; input_tokens?: number; output_tokens?: number } | undefined;
              if (usage) {
                streamPromptTokens = Number(usage.prompt_tokens ?? usage.input_tokens ?? streamPromptTokens);
                streamCompletionTokens = Number(usage.completion_tokens ?? usage.output_tokens ?? streamCompletionTokens);
              }
              const choices = Array.isArray(parsed.choices) ? parsed.choices : [];
              const delta = (choices[0] as { delta?: { content?: string; tool_calls?: Array<{ function?: { name?: string; arguments?: string } }> } } | undefined)?.delta;
              if (typeof delta?.content === "string") accumulatedText += delta.content;
              if (Array.isArray(delta?.tool_calls)) {
                for (const tc of delta.tool_calls) {
                  if (typeof tc.function?.name === "string") accumulatedToolText += ` ${tc.function.name}`;
                  if (typeof tc.function?.arguments === "string") accumulatedToolText += tc.function.arguments;
                }
              }
              // Anthropic streaming text_delta / input_json_delta
              const aDelta = parsed.delta as { text?: string; partial_json?: string } | undefined;
              if (typeof aDelta?.text === "string") accumulatedText += aDelta.text;
              if (typeof aDelta?.partial_json === "string") accumulatedToolText += aDelta.partial_json;
              const cb = parsed.content_block as { type?: string; name?: string } | undefined;
              if (cb?.type === "tool_use" && typeof cb.name === "string") accumulatedToolText += ` ${cb.name}`;
            } catch {
              // skip non-JSON keepalives
            }
          }

          const hit =
            findBlockedKeywordInText(accumulatedToolText, blockedTools) ??
            findBlockedKeywordInText(accumulatedText, blockedTools);
          if (hit) {
            held = true;
            await reader.cancel().catch(() => {});
            const latencyMs = Date.now() - startedAt;
            const pTokens = estimateTokensFromText(outboundBody);
            const cTokens = estimateTokensFromText(accumulatedText + accumulatedToolText);
            const costUsd = estimateCostUsd(
              activeModel,
              pTokens,
              cTokens,
              preflight.custom_input_price_per_1m,
              preflight.custom_output_price_per_1m
            );
            const recorded = await recordProxyEvent({
              agentKey,
              model: activeModel,
              protocol,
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
                matched_rule: hit.rule,
                matched_direction: "outgoing",
                matched_tool: hit.toolName,
              },
              responseSummary: {
                blocked_by: "KillLatch-Firewall",
                rule: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
                stream_aborted: true,
              },
              holdMatchedRule: hit.rule,
              holdDirection: "outgoing",
              holdToolName: hit.toolName,
            }).catch(() => ({} as { approval_id?: string | null }));

            const sseError = JSON.stringify({
              error: {
                message: `Stream halted by KillLatch: outgoing output matched blocked rule "${hit.rule}".`,
                type: "agentgate_firewall_error",
                code: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
                protected_by: "KillLatch-Firewall",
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
      hourlySpendUsd: hourlySpend,
      protocol,
      agentName: preflight.agent_name,
      latencyMs: Date.now() - startedAt,
      requestId,
      rateLimitLimit,
      rateLimitRemaining,
      piiRedactedCount,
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
    const headers = buildAgentGateHeaders({
      status: "ALLOWED",
      spendUsd: currentSpend,
      hourlySpendUsd: hourlySpend,
      protocol,
      agentName: preflight.agent_name,
      latencyMs: Date.now() - startedAt,
      requestId,
      rateLimitLimit,
      rateLimitRemaining,
      piiRedactedCount,
    });
    headers.set("Content-Type", contentType || "text/plain");
    return new NextResponse(redactSecrets(rawResponseText), { status: upstreamRes.status, headers });
  }

  const latencyMs = Date.now() - startedAt;
  const responseModel =
    typeof responseJson.model === "string" && responseJson.model.trim()
      ? responseJson.model.trim()
      : activeModel;

  const { promptTokens, completionTokens, totalTokens } = extractUniversalUsage(
    responseJson,
    outboundBody,
    rawResponseText
  );
  const costUsd = estimateCostUsd(
    responseModel,
    promptTokens,
    completionTokens,
    preflight.custom_input_price_per_1m,
    preflight.custom_output_price_per_1m
  );

  // Outgoing high-risk tool inspection (OpenAI Chat, Responses, Anthropic, Gemini)
  const outgoingMatch = inspectOutgoingPayload(
    responseJson,
    blockedTools,
    allowTools,
    denyByDefault
  );
  if (outgoingMatch) {
    if (shadowMode) {
      shadowTriggeredRule = shadowTriggeredRule ?? `OUTGOING_HOLD:${outgoingMatch.matchedRule}`;
    } else {
      const recorded = await recordProxyEvent({
        agentKey,
        model: responseModel,
        protocol,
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
          pii_redacted: piiRedactedCount,
        },
        responseSummary: {
          ...buildResponseSummary(responseJson),
          blocked_by: "KillLatch-Firewall",
          rule: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
        },
        holdMatchedRule: outgoingMatch.matchedRule,
        holdDirection: "outgoing",
        holdToolName: outgoingMatch.toolName,
      }).catch(() => ({} as { approval_id?: string | null; current_spend_usd?: number }));

      void dispatchAlertWebhooks(preflight.webhooks, {
        event: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
        agentName: preflight.agent_name ?? "Agent",
        protocol,
        message: outgoingMatch.reason,
        spendUsd: Number(recorded.current_spend_usd ?? currentSpend + costUsd),
        httpStatus: 403,
        timestamp: new Date().toISOString(),
      });

      return buildBlockedResponse({
        httpStatus: 403,
        code: "AGENTGATE_TOOL_HELD_FOR_APPROVAL",
        protocol,
        message: `${outgoingMatch.reason} Execution halted and queued in Pending Approvals.`,
        spendUsd: Number(recorded.current_spend_usd ?? currentSpend + costUsd),
        savedUsd: savedUsd + 0.012,
        hourlySpendUsd: hourlySpend + costUsd,
        agentName: preflight.agent_name,
        latencyMs,
        requestId,
        rateLimitLimit,
        rateLimitRemaining,
        details: {
          approval_id: recorded.approval_id ?? null,
          matched_rule: outgoingMatch.matchedRule,
          direction: "outgoing",
          tool_name: outgoingMatch.toolName,
        },
      });
    }
  }

  // Store exact deterministic response in cache (non-blocking)
  if (canUseCache && cacheKey && upstreamRes.ok) {
    await setCachedResponse({
      agentKey,
      cacheKey,
      model: responseModel,
      responseJson,
      estimatedCostUsd: costUsd,
      ttlSeconds: Number(preflight.cache_ttl_seconds ?? 3600),
    });
  } else {
    cacheStatus = "BYPASS";
  }

  let updatedSpend = currentSpend + costUsd;
  try {
    const recorded = await recordProxyEvent({
      agentKey,
      model: responseModel,
      protocol,
      status: "ALLOWED",
      httpStatus: upstreamRes.status,
      promptTokens,
      completionTokens,
      totalTokens,
      estimatedCostUsd: costUsd,
      latencyMs,
      requestSummary: {
        ...redactedReqSummary,
        ...(piiRedactedCount > 0 ? { pii_redacted: piiRedactedCount } : {}),
        ...(fallbackUsed ? { fallback_used: true, fallback_provider: preflight.fallback_provider } : {}),
        ...(modelDowngraded ? { model_downgraded: true, target_model: activeModel } : {}),
        ...(shadowTriggeredRule ? { shadow_would_block: shadowTriggeredRule } : {}),
      },
      responseSummary: buildResponseSummary(responseJson),
    });
    if (recorded.current_spend_usd !== undefined) {
      updatedSpend = Number(recorded.current_spend_usd);
    }
  } catch {
    // Non-blocking telemetry failure
  }

  const headers = buildAgentGateHeaders({
    status: "ALLOWED",
    spendUsd: updatedSpend,
    savedUsd,
    hourlySpendUsd: hourlySpend + costUsd,
    protocol,
    agentName: preflight.agent_name,
    latencyMs,
    requestId,
    rateLimitLimit,
    rateLimitRemaining,
    piiRedactedCount,
    cacheStatus,
    fallbackUsed,
    shadowBlocked: shadowTriggeredRule,
  });

  return NextResponse.json(responseJson, { status: upstreamRes.status, headers });
}
