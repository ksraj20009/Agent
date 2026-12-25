import { NextResponse } from "next/server";
import type { ProtocolId } from "./types";

export interface AgentGateHeaderOptions {
  status: "ALLOWED" | "BLOCKED" | "CACHED";
  spendUsd: number;
  savedUsd?: number;
  hourlySpendUsd?: number;
  protocol?: ProtocolId;
  ruleCode?: string | null;
  agentName?: string | null;
  latencyMs?: number;
  requestId?: string;
  retryAfterSeconds?: number;
  rateLimitLimit?: number;
  rateLimitRemaining?: number;
  piiRedactedCount?: number;
  cacheStatus?: "HIT" | "MISS" | "BYPASS";
  fallbackUsed?: boolean;
  shadowBlocked?: string | null;
}

export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, x-agentwall-id, x-agentgate-id, x-api-key, x-goog-api-key, x-user-id, anthropic-version, anthropic-beta",
  "Access-Control-Expose-Headers":
    "X-Protected-By, X-AgentWall-Status, X-AgentWall-Spend-USD, X-AgentWall-Saved-USD, X-AgentWall-Hourly-Spend-USD, X-AgentWall-Protocol, X-AgentWall-Rule, X-AgentWall-Agent, X-AgentWall-Latency-Ms, X-AgentWall-Request-Id, X-AgentWall-PII-Redacted, X-AgentWall-Cache, X-AgentWall-Fallback, X-AgentWall-Shield, X-AgentWall-Safe-Mode, X-AgentGate-Status, X-AgentGate-Spend-USD, X-AgentGate-Saved-USD, X-AgentGate-Hourly-Spend-USD, X-AgentGate-Protocol, X-AgentGate-Rule, X-AgentGate-Agent, X-AgentGate-Latency-Ms, X-AgentGate-Request-Id, X-AgentGate-PII-Redacted, X-AgentGate-Cache, X-AgentGate-Fallback, X-RateLimit-Limit, X-RateLimit-Remaining, Retry-After",
};

export function buildAgentGateHeaders(opts: AgentGateHeaderOptions): Headers {
  const headers = new Headers(CORS_HEADERS);
  const spendStr = Math.max(0, opts.spendUsd || 0).toFixed(6);
  const savedStr = Math.max(0, opts.savedUsd || 0).toFixed(6);

  // Canonical AgentWall headers
  headers.set("X-Protected-By", "AgentWall-Firewall");
  headers.set("X-AgentWall-Shield", opts.status === "BLOCKED" ? "BLOCKED" : "ACTIVE");
  headers.set("X-AgentWall-Safe-Mode", "HUMAN-IN-LOOP-BYOK");
  headers.set("X-AgentWall-Status", opts.status);
  headers.set("X-AgentWall-Spend-USD", spendStr);
  headers.set("X-AgentWall-Saved-USD", savedStr);

  // Silent backwards-compatible AgentWall aliases
  headers.set("X-AgentGate-Legacy-Alias", "AgentGate-Firewall");
  headers.set("X-AgentGate-Status", opts.status);
  headers.set("X-AgentGate-Spend-USD", spendStr);
  headers.set("X-AgentGate-Saved-USD", savedStr);
  headers.set("Cache-Control", "no-store, max-age=0");

  if (typeof opts.hourlySpendUsd === "number") {
    const hourlyStr = Math.max(0, opts.hourlySpendUsd).toFixed(6);
    headers.set("X-AgentWall-Hourly-Spend-USD", hourlyStr);
    headers.set("X-AgentGate-Hourly-Spend-USD", hourlyStr);
  }
  if (opts.protocol) {
    headers.set("X-AgentWall-Protocol", opts.protocol);
    headers.set("X-AgentGate-Protocol", opts.protocol);
  }
  if (opts.ruleCode) {
    headers.set("X-AgentWall-Rule", opts.ruleCode);
    headers.set("X-AgentGate-Rule", opts.ruleCode);
  }
  if (opts.agentName) {
    const cleanName = opts.agentName.replace(/[^\x20-\x7E]/g, "").slice(0, 60);
    headers.set("X-AgentWall-Agent", cleanName);
    headers.set("X-AgentGate-Agent", cleanName);
  }
  if (typeof opts.latencyMs === "number") {
    const msStr = String(Math.max(0, Math.round(opts.latencyMs)));
    headers.set("X-AgentWall-Latency-Ms", msStr);
    headers.set("X-AgentGate-Latency-Ms", msStr);
  }
  if (opts.requestId) {
    headers.set("X-AgentWall-Request-Id", opts.requestId);
    headers.set("X-AgentGate-Request-Id", opts.requestId);
  }
  if (typeof opts.rateLimitLimit === "number") headers.set("X-RateLimit-Limit", String(Math.max(0, opts.rateLimitLimit)));
  if (typeof opts.rateLimitRemaining === "number") headers.set("X-RateLimit-Remaining", String(Math.max(0, opts.rateLimitRemaining)));
  if (typeof opts.piiRedactedCount === "number" && opts.piiRedactedCount > 0) {
    headers.set("X-AgentWall-PII-Redacted", String(opts.piiRedactedCount));
    headers.set("X-AgentGate-PII-Redacted", String(opts.piiRedactedCount));
  }
  if (opts.cacheStatus) {
    headers.set("X-AgentWall-Cache", opts.cacheStatus);
    headers.set("X-AgentGate-Cache", opts.cacheStatus);
  }
  if (opts.fallbackUsed) {
    headers.set("X-AgentWall-Fallback", "true");
    headers.set("X-AgentGate-Fallback", "true");
  }
  if (opts.shadowBlocked) {
    headers.set("X-AgentWall-Shadow-Rule", opts.shadowBlocked);
    headers.set("X-AgentGate-Shadow-Rule", opts.shadowBlocked);
  }
  if (typeof opts.retryAfterSeconds === "number" && opts.retryAfterSeconds > 0) {
    headers.set("Retry-After", String(Math.ceil(opts.retryAfterSeconds)));
  }

  return headers;
}

export function buildBlockedResponse(params: {
  httpStatus: number;
  code: string;
  message: string;
  spendUsd: number;
  savedUsd?: number;
  hourlySpendUsd?: number;
  protocol?: ProtocolId;
  agentName?: string | null;
  latencyMs?: number;
  requestId?: string;
  retryAfterSeconds?: number;
  rateLimitLimit?: number;
  rateLimitRemaining?: number;
  details?: Record<string, unknown>;
}): NextResponse {
  const headers = buildAgentGateHeaders({
    status: "BLOCKED",
    spendUsd: params.spendUsd,
    savedUsd: params.savedUsd,
    hourlySpendUsd: params.hourlySpendUsd,
    protocol: params.protocol,
    ruleCode: params.code,
    agentName: params.agentName,
    latencyMs: params.latencyMs,
    requestId: params.requestId,
    retryAfterSeconds: params.retryAfterSeconds,
    rateLimitLimit: params.rateLimitLimit,
    rateLimitRemaining: params.rateLimitRemaining,
  });

  return NextResponse.json(
    {
      error: {
        message: params.message,
        type: "agentwall_firewall_error",
        code: params.code,
        brand: "AgentWall",
        protected_by: "AgentWall-Firewall",
        docs_url: `/docs#${params.code.toLowerCase()}`,
        protocol: params.protocol ?? "openai_chat",
        status: "BLOCKED",
        request_id: params.requestId ?? null,
        spend_usd: Number(Math.max(0, params.spendUsd || 0).toFixed(6)),
        saved_usd: Number(Math.max(0, params.savedUsd || 0).toFixed(6)),
        timestamp: new Date().toISOString(),
        ...(params.details ? { details: params.details } : {}),
      },
    },
    { status: params.httpStatus, headers }
  );
}
