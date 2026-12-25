import { NextResponse } from "next/server";
import { buildAgentGateHeaders } from "@/lib/proxy-headers";

export async function GET() {
  const headers = buildAgentGateHeaders({
    status: "ALLOWED",
    spendUsd: 0,
  });

  return NextResponse.json(
    {
      service: "AgentWall",
      legacy_alias: "AgentGate",
      status: "ok",
      protected_by: "AgentWall-Firewall",
      safe_mode: "HUMAN-IN-LOOP-BYOK",
      version: "7.0.0",
      protocols: 6,
      providers: 14,
      rls_tables: 18,
      features: ["multi_agent_workflows", "oauth_otp_auth", "auth_firewall", "mcp_v7", "zero_key_tools"],
      supabase_configured: Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      ),
      timestamp: new Date().toISOString(),
    },
    { status: 200, headers }
  );
}
