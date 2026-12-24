import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import type { ProtocolId, ProxyPreflightResult, ProxyRecordResult } from "@/lib/types";

function createProxyClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or Supabase key environment variables."
    );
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
    throw new Error(`AgentGate preflight RPC failed: ${error.message}`);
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
  status: "ALLOWED" | "BLOCKED" | "HELD_FOR_APPROVAL" | "UPSTREAM_ERROR";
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
    throw new Error(`AgentGate record event RPC failed: ${error.message}`);
  }

  return (data ?? {}) as ProxyRecordResult;
}
