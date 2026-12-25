import { NextResponse } from "next/server";
import { CORS_HEADERS } from "@/lib/proxy-headers";
import { resolveAnthropicMessagesEndpoint } from "@/lib/providers";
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
    protocol: "anthropic_messages",
    resolveUpstream: resolveAnthropicMessagesEndpoint,
    extractAuth: (req) => {
      const xApiKey = req.headers.get("x-api-key")?.trim();
      const auth = req.headers.get("authorization");
      const bearer = auth?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
      const key = xApiKey || bearer;
      if (!key) return null;

      const headers: Record<string, string> = {
        "x-api-key": key,
        "anthropic-version": req.headers.get("anthropic-version") || "2023-06-01",
      };
      const beta = req.headers.get("anthropic-beta");
      if (beta) headers["anthropic-beta"] = beta;
      return { headers };
    },
  });
}
