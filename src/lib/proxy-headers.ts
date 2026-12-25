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
    "Content-Type, Authorization, x-agentgate-id, x-api-key, x-goog-api-key, x-user-id, anthropic-version, anthropic-beta",
  "Access-Control-Expose-Headers":
    "X-Protected-By, X-KillLatch-Shield, X-KillLatch-Safe-Mode, X-KillLatch-Status, X-KillLatch-Spend-USD, X-KillLatch-Saved-USD, X-KillLatch-Hourly-Spend-USD, X-KillLatch-Protocol, X-KillLatch-Rule, X-KillLatch-Agent, X-KillLatch-Latency-Ms, X-KillLatch-Request-Id, X-KillLatch-PII-Redacted, X-KillLatch-Cache, X-KillLatch-Fallback, X-RateLimit-Limit, X-RateLimit-Remaining, Retry-After",
};

export function buildAgentGateHeaders(opts: AgentGateHeaderOptions): Headers {
  const headers = new Headers(CORS_HEADERS);
  headers.set("X-Protected-By", "KillLatch-Firewall");
  headers.set("X-KillLatch-Shield", opts.status === "BLOCKED" ? "BLOCKED" : "ACTIVE");
  headers.set("X-KillLatch-Safe-Mode", "HUMAN-IN-LOOP-BYOK");
  headers.set("X-KillLatch-Status", opts.status);
  headers.set("X-KillLatch-Spend-USD", Math.max(0, opts.spendUsd || 0).toFixed(6));
  headers.set("X-KillLatch-Saved-USD", Math.max(0, opts.savedUsd || 0).toFixed(6));
  headers.set("Cache-Control", "no-store, max-age=0");

  if (typeof opts.hourlySpendUsd === "number") {
    headers.set("X-KillLatch-Hourly-Spend-USD", Math.max(0, opts.hourlySpendUsd).toFixed(6));
  }
  if (opts.protocol) headers.set("X-KillLatch-Protocol", opts.protocol);
  if (opts.ruleCode) headers.set("X-KillLatch-Rule", opts.ruleCode);
  if (opts.agentName) headers.set("X-KillLatch-Agent", opts.agentName.replace(/[^\x20-\x7E]/g, "").slice(0, 60));
  if (typeof opts.latencyMs === "number") headers.set("X-KillLatch-Latency-Ms", String(Math.max(0, Math.round(opts.latencyMs))));
  if (opts.requestId) headers.set("X-KillLatch-Request-Id", opts.requestId);
  if (typeof opts.rateLimitLimit === "number") headers.set("X-RateLimit-Limit", String(Math.max(0, opts.rateLimitLimit)));
  if (typeof opts.rateLimitRemaining === "number") headers.set("X-RateLimit-Remaining", String(Math.max(0, opts.rateLimitRemaining)));
  if (typeof opts.piiRedactedCount === "number" && opts.piiRedactedCount > 0) headers.set("X-KillLatch-PII-Redacted", String(opts.piiRedactedCount));
  if (opts.cacheStatus) headers.set("X-KillLatch-Cache", opts.cacheStatus);
  if (opts.fallbackUsed) headers.set("X-KillLatch-Fallback", "true");
  if (opts.shadowBlocked) headers.set("X-KillLatch-Shadow-Rule", opts.shadowBlocked);
  if (typeof opts.retryAfterSeconds === "number" && opts.retryAfterSeconds > 0) headers.set("Retry-After", String(Math.ceil(opts.retryAfterSeconds)));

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
        type: "agentgate_firewall_error",
        code: params.code,
        protected_by: "KillLatch-Firewall",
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
