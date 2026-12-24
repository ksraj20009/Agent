import { NextResponse } from "next/server";
import { buildAgentGateHeaders, CORS_HEADERS } from "@/lib/proxy-headers";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      ...CORS_HEADERS,
      "X-Protected-By": "AgentGate-Firewall",
    },
  });
}

export async function GET() {
  const headers = buildAgentGateHeaders({ status: "ALLOWED", spendUsd: 0 });
  return NextResponse.json(
    {
      object: "list",
      protected_by: "AgentGate-Firewall",
      data: [
        { id: "gpt-4o-mini", object: "model", owned_by: "openai" },
        { id: "gpt-4o", object: "model", owned_by: "openai" },
        { id: "gpt-4.1-mini", object: "model", owned_by: "openai" },
        { id: "llama-3.3-70b-versatile", object: "model", owned_by: "groq" },
        { id: "deepseek-chat", object: "model", owned_by: "deepseek" },
        { id: "deepseek-reasoner", object: "model", owned_by: "deepseek" },
      ],
    },
    { status: 200, headers }
  );
}
