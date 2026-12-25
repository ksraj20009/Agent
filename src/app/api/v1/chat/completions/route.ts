import { NextResponse } from "next/server";
import { CORS_HEADERS } from "@/lib/proxy-headers";
import { resolveChatCompletionsEndpoint } from "@/lib/providers";
import { handleUniversalLlmProxy } from "@/lib/universal-proxy";

export const maxDuration = 60;

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: { ...CORS_HEADERS, "X-Protected-By": "AgentWall-Firewall" },
  });
}

export async function POST(request: Request) {
  return handleUniversalLlmProxy({
    request,
    protocol: "openai_chat",
    resolveUpstream: resolveChatCompletionsEndpoint,
    extractAuth: (req) => {
      const auth = req.headers.get("authorization");
      const match = auth?.match(/^Bearer\s+(.+)$/i);
      const key = match?.[1]?.trim() || req.headers.get("x-api-key")?.trim();
      return key ? { headers: { Authorization: `Bearer ${key}` } } : null;
    },
  });
}
