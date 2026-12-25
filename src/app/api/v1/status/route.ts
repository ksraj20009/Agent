import { NextResponse } from "next/server";
import { buildAgentGateHeaders, buildBlockedResponse, CORS_HEADERS } from "@/lib/proxy-headers";
import { runProxyPreflight } from "@/lib/supabase/proxy-db";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: { ...CORS_HEADERS, "X-Protected-By": "AgentWall-Firewall" },
  });
}

export async function GET(request: Request) {
  const agentKey = request.headers.get("x-agentgate-id")?.trim() ?? "";
  if (!agentKey) {
    return buildBlockedResponse({
      httpStatus: 401,
      code: "AGENTGATE_MISSING_AGENT_ID",
      protocol: "rest_guard",
      message: "Missing required x-agentgate-id header.",
      spendUsd: 0,
    });
  }

  const status = await runProxyPreflight({
    agentKey,
    model: null,
    requestSummary: {},
    protocol: "rest_guard",
    consumeQuota: false,
  });

  if (status.code === "AGENTGATE_AGENT_NOT_FOUND" || status.code === "AGENTGATE_MISSING_AGENT_ID") {
    return buildBlockedResponse({
      httpStatus: status.http_status ?? 404,
      code: status.code,
      protocol: "rest_guard",
      message: status.message ?? "Agent not found.",
      spendUsd: 0,
    });
  }

  const { webhooks: _ignore, ...safeStatus } = status;
  void _ignore;

  return NextResponse.json(
    {
      protected_by: "AgentWall-Firewall",
      ...safeStatus,
    },
    {
      status: 200,
      headers: buildAgentGateHeaders({
        status: status.allowed ? "ALLOWED" : "BLOCKED",
        spendUsd: Number(status.current_spend_usd ?? 0),
        hourlySpendUsd: Number(status.hourly_spend_usd ?? 0),
        agentName: status.agent_name,
        rateLimitLimit: status.effective_max_rpm ?? status.max_rpm,
        rateLimitRemaining: status.rpm_remaining,
      }),
    }
  );
}
