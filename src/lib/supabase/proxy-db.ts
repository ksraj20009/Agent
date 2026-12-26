import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { ProtocolId, ProxyPreflightResult, ProxyRecordResult } from "@/lib/types";

let warnedAnonFallback = false;

function createProxyClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL environment variable.");
  }

  let key = serviceKey;
  if (!key) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Missing SUPABASE_SERVICE_ROLE_KEY environment variable (required for proxy endpoints in production)."
      );
    }
    if (!anonKey) {
      throw new Error(
        "Missing SUPABASE_SERVICE_ROLE_KEY and NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables."
      );
    }
    if (!warnedAnonFallback) {
      warnedAnonFallback = true;
      console.warn(
        "[AgentGate] SUPABASE_SERVICE_ROLE_KEY is unset; falling back to anon key in non-production mode."
      );
    }
    key = anonKey;
  }

  return createSupabaseClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export async function runProxyPreflight(params: {
  agentKey: string;
  model: string | null;
  requestSummary: Record<string, unknown>;
  protocol?: ProtocolId;
  consumeQuota?: boolean;
}): Promise<ProxyPreflightResult> {
  const client = createProxyClient();
  const { data, error } = await client.rpc("proxy_preflight", {
    p_agent_key: params.agentKey,
    p_model: params.model,
    p_request_summary: params.requestSummary,
    p_protocol: params.protocol ?? "openai_chat",
    p_consume_quota: params.consumeQuota ?? true,
  });

  if (error) {
    throw new Error(`KillLatch preflight RPC failed: ${error.message}`);
  }

  return (data ?? {
    allowed: false,
    http_status: 500,
    code: "AGENTGATE_INTERNAL_ERROR",
    message: "Empty preflight result.",
    current_spend_usd: 0,
  }) as ProxyPreflightResult;
}

export async function recordProxyEvent(params: {
  agentKey: string;
  model: string;
  protocol?: ProtocolId;
  status: "ALLOWED" | "BLOCKED" | "HELD_FOR_APPROVAL" | "UPSTREAM_ERROR" | "CACHED";
  ruleCode?: string | null;
  httpStatus: number;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  estimatedCostUsd?: number;
  latencyMs?: number;
  requestSummary?: Record<string, unknown>;
  responseSummary?: Record<string, unknown>;
  holdMatchedRule?: string | null;
  holdDirection?: "incoming" | "outgoing" | null;
  holdToolName?: string | null;
}): Promise<ProxyRecordResult> {
  const client = createProxyClient();
  const { data, error } = await client.rpc("proxy_record_event", {
    p_agent_key: params.agentKey,
    p_model: params.model,
    p_status: params.status,
    p_rule_code: params.ruleCode ?? null,
    p_http_status: params.httpStatus,
    p_prompt_tokens: params.promptTokens ?? 0,
    p_completion_tokens: params.completionTokens ?? 0,
    p_total_tokens: params.totalTokens ?? 0,
    p_estimated_cost_usd: params.estimatedCostUsd ?? 0,
    p_latency_ms: params.latencyMs ?? 0,
    p_request_summary: params.requestSummary ?? {},
    p_response_summary: params.responseSummary ?? {},
    p_hold_matched_rule: params.holdMatchedRule ?? null,
    p_hold_direction: params.holdDirection ?? null,
    p_hold_tool_name: params.holdToolName ?? null,
    p_protocol: params.protocol ?? "openai_chat",
  });

  if (error) {
    throw new Error(`KillLatch record event RPC failed: ${error.message}`);
  }

  return (data ?? {}) as ProxyRecordResult;
}

export async function getCachedResponse(params: {
  agentKey: string;
  cacheKey: string;
}): Promise<{
  hit: boolean;
  response_json?: Record<string, unknown>;
  model?: string;
  saved_usd?: number;
  total_saved_usd?: number;
}> {
  try {
    const client = createProxyClient();
    const { data, error } = await client.rpc("proxy_cache_get", {
      p_agent_key: params.agentKey,
      p_cache_key: params.cacheKey,
    });
    if (error || !data || !data.hit) return { hit: false };
    return data as {
      hit: boolean;
      response_json?: Record<string, unknown>;
      model?: string;
      saved_usd?: number;
      total_saved_usd?: number;
    };
  } catch {
    return { hit: false };
  }
}

export async function setCachedResponse(params: {
  agentKey: string;
  cacheKey: string;
  model: string;
  responseJson: Record<string, unknown>;
  estimatedCostUsd: number;
  ttlSeconds: number;
}): Promise<void> {
  try {
    const client = createProxyClient();
    await client.rpc("proxy_cache_set", {
      p_agent_key: params.agentKey,
      p_cache_key: params.cacheKey,
      p_model: params.model,
      p_response: params.responseJson,
      p_saved_usd: params.estimatedCostUsd,
      p_ttl_seconds: params.ttlSeconds,
    });
  } catch {
    // Non-blocking cache write failure
  }
}
