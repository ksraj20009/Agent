import { NextResponse } from "next/server";

export interface AgentGateHeaderOptions {
  status: "ALLOWED" | "BLOCKED";
  spendUsd: number;
  ruleCode?: string | null;
  agentName?: string | null;
  latencyMs?: number;
  requestId?: string;
  retryAfterSeconds?: number;
}

export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, x-agentgate-id, x-api-key",
  "Access-Control-Expose-Headers":
    "X-Protected-By, X-AgentGate-Status, X-AgentGate-Spend-USD, X-AgentGate-Rule, X-AgentGate-Agent, X-AgentGate-Latency-Ms, X-AgentGate-Request-Id, Retry-After",
};

export function buildAgentGateHeaders(opts: AgentGateHeaderOptions): Headers {
  const headers = new Headers(CORS_HEADERS);
  headers.set("X-Protected-By", "AgentGate-Firewall");
  headers.set("X-AgentGate-Status", opts.status);
  headers.set("X-AgentGate-Spend-USD", Math.max(0, opts.spendUsd || 0).toFixed(6));
  headers.set("Cache-Control", "no-store, max-age=0");

  if (opts.ruleCode) {
    headers.set("X-AgentGate-Rule", opts.ruleCode);
  }
  if (opts.agentName) {
    headers.set("X-AgentGate-Agent", opts.agentName.replace(/[^\x20-\x7E]/g, "").slice(0, 60));
  }
  if (typeof opts.latencyMs === "number") {
    headers.set("X-AgentGate-Latency-Ms", String(Math.max(0, Math.round(opts.latencyMs))));
  }
  if (opts.requestId) {
    headers.set("X-AgentGate-Request-Id", opts.requestId);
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
  agentName?: string | null;
  latencyMs?: number;
  requestId?: string;
  retryAfterSeconds?: number;
  details?: Record<string, unknown>;
}): NextResponse {
  const headers = buildAgentGateHeaders({
    status: "BLOCKED",
    spendUsd: params.spendUsd,
    ruleCode: params.code,
    agentName: params.agentName,
    latencyMs: params.latencyMs,
    requestId: params.requestId,
    retryAfterSeconds: params.retryAfterSeconds,
  });

  return NextResponse.json(
    {
      error: {
        message: params.message,
        type: "agentgate_firewall_error",
        code: params.code,
        protected_by: "AgentGate-Firewall",
        status: "BLOCKED",
        request_id: params.requestId ?? null,
        spend_usd: Number(Math.max(0, params.spendUsd || 0).toFixed(6)),
        timestamp: new Date().toISOString(),
        ...(params.details ? { details: params.details } : {}),
      },
    },
    { status: params.httpStatus, headers }
  );
}
