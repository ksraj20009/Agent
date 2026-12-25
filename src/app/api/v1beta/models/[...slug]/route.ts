import { NextResponse } from "next/server";
import { CORS_HEADERS } from "@/lib/proxy-headers";
import { resolveGeminiEndpoint, validateGeminiModelPath } from "@/lib/providers";
import { handleUniversalLlmProxy } from "@/lib/universal-proxy";

export const maxDuration = 60;

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: { ...CORS_HEADERS, "X-Protected-By": "KillLatch-Firewall" },
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string[] }> }
) {
  const { slug } = await context.params;
  const rawJoined = slug.join("/");
  const pathCheck = validateGeminiModelPath(rawJoined);
  if (!pathCheck.ok) {
    return NextResponse.json(
      {
        error: {
          code: "AGENTGATE_INVALID_MODEL_PATH",
          message: pathCheck.error,
          protected_by: "KillLatch-Firewall",
        },
      },
      { status: 400, headers: { ...CORS_HEADERS, "X-Protected-By": "KillLatch-Firewall" } }
    );
  }

  const url = new URL(request.url);
  if (url.searchParams.has("key") && process.env.NODE_ENV === "production") {
    return NextResponse.json(
      {
        error: {
          code: "AGENTGATE_QUERY_KEY_DISABLED",
          message: "Passing API keys via ?key= query parameter is disabled in production. Use the x-goog-api-key header.",
          protected_by: "KillLatch-Firewall",
        },
      },
      { status: 400, headers: { ...CORS_HEADERS, "X-Protected-By": "KillLatch-Firewall" } }
    );
  }

  const modelName = pathCheck.path.split(":")[0] || "gemini-2.5-flash";

  return handleUniversalLlmProxy({
    request,
    protocol: "gemini_generate",
    modelOverride: modelName,
    resolveUpstream: (provider, customBaseUrl) =>
      resolveGeminiEndpoint(provider, customBaseUrl, pathCheck.path),
    extractAuth: (req) => {
      const headerKey = req.headers.get("x-goog-api-key")?.trim();
      const bearer = req.headers
        .get("authorization")
        ?.match(/^Bearer\s+(.+)$/i)?.[1]
        ?.trim();
      const reqUrl = new URL(req.url);
      const queryKey = process.env.NODE_ENV !== "production" ? reqUrl.searchParams.get("key")?.trim() : "";
      if (queryKey) {
        console.warn("[KillLatch] Deprecated ?key= query auth used in non-production mode; prefer x-goog-api-key header.");
      }
      const key = headerKey || bearer || queryKey;
      if (!key) return null;

      // Never forward API keys in outbound URL query strings
      return {
        headers: { "x-goog-api-key": key },
      };
    },
  });
}
