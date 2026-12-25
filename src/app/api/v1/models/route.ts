import { NextResponse } from "next/server";
import { buildAgentGateHeaders, CORS_HEADERS } from "@/lib/proxy-headers";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: { ...CORS_HEADERS, "X-Protected-By": "AgentWall-Firewall" },
  });
}

export async function GET() {
  const headers = buildAgentGateHeaders({ status: "ALLOWED", spendUsd: 0 });
  return NextResponse.json(
    {
      object: "list",
      protected_by: "AgentWall-Firewall",
      supported_protocols: [
        "/api/v1/chat/completions",
        "/api/v1/responses",
        "/api/v1/messages",
        "/api/v1beta/models/{model}:generateContent",
        "/api/v1/mcp",
        "/api/v1/guard",
        "/api/v1/status",
      ],
      data: [
        { id: "gpt-4o-mini", object: "model", owned_by: "openai" },
        { id: "gpt-4o", object: "model", owned_by: "openai" },
        { id: "gpt-4.1-mini", object: "model", owned_by: "openai" },
        { id: "gpt-5-mini", object: "model", owned_by: "openai" },
        { id: "claude-sonnet-4-20250514", object: "model", owned_by: "anthropic" },
        { id: "claude-3-5-haiku-latest", object: "model", owned_by: "anthropic" },
        { id: "gemini-2.5-flash", object: "model", owned_by: "google" },
        { id: "gemini-2.5-pro", object: "model", owned_by: "google" },
        { id: "deepseek-chat", object: "model", owned_by: "deepseek" },
        { id: "deepseek-reasoner", object: "model", owned_by: "deepseek" },
        { id: "llama-3.3-70b-versatile", object: "model", owned_by: "groq" },
        { id: "grok-3-mini-beta", object: "model", owned_by: "xai" },
        { id: "mistral-small-latest", object: "model", owned_by: "mistral" },
        { id: "sonar", object: "model", owned_by: "perplexity" },
        { id: "command-a-03-2025", object: "model", owned_by: "cohere" },
      ],
    },
    { status: 200, headers }
  );
}
