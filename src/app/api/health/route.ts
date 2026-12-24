import { NextResponse } from "next/server";
import { buildAgentGateHeaders } from "@/lib/proxy-headers";

export async function GET() {
  const headers = buildAgentGateHeaders({
    status: "ALLOWED",
    spendUsd: 0,
  });

  return NextResponse.json(
    {
      service: "AgentGate",
      status: "ok",
      protected_by: "AgentGate-Firewall",
      version: "1.0.0",
      timestamp: new Date().toISOString(),
    },
    { status: 200, headers }
  );
}
