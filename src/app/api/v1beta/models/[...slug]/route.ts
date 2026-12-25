import { NextResponse } from "next/server";
import { CORS_HEADERS } from "@/lib/proxy-headers";
import { resolveGeminiEndpoint } from "@/lib/providers";
import { handleUniversalLlmProxy } from "@/lib/universal-proxy";

export const maxDuration = 60;

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: { ...CORS_HEADERS, "X-Protected-By": "AgentWall-Firewall" },
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string[] }> }
) {
  const { slug } = await context.params;
  const joined = slug.join("/");
  const modelName = joined.split(":")[0] || "gemini-2.5-flash";

  return handleUniversalLlmProxy({
    request,
    protocol: "gemini_generate",
    modelOverride: modelName,
    resolveUpstream: (provider, customBaseUrl) =>
      resolveGeminiEndpoint(provider, customBaseUrl, joined),
    extractAuth: (req) => {
      const headerKey = req.headers.get("x-goog-api-key")?.trim();
      const url = new URL(req.url);
      const queryKey = url.searchParams.get("key")?.trim();
      const bearer = req.headers
        .get("authorization")
        ?.match(/^Bearer\s+(.+)$/i)?.[1]
        ?.trim();
      const key = headerKey || queryKey || bearer;
      if (!key) return null;

      return {
        headers: { "x-goog-api-key": key },
        ...(queryKey ? { queryAppend: `key=${encodeURIComponent(queryKey)}` } : {}),
      };
    },
  });
}
