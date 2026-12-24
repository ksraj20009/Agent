import type { ProviderId } from "./types";

export interface ProviderPreset {
  id: ProviderId;
  label: string;
  shortLabel: string;
  baseUrl: string;
  defaultModel: string;
  keyPlaceholder: string;
  docsHint: string;
}

export const PROVIDER_PRESETS: Record<ProviderId, ProviderPreset> = {
  openai: {
    id: "openai",
    label: "OpenAI",
    shortLabel: "OpenAI",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    keyPlaceholder: "sk-proj-...",
    docsHint: "Forwards to api.openai.com/v1",
  },
  openrouter: {
    id: "openrouter",
    label: "OpenRouter",
    shortLabel: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "openai/gpt-4o-mini",
    keyPlaceholder: "sk-or-v1-...",
    docsHint: "Forwards to openrouter.ai/api/v1",
  },
  groq: {
    id: "groq",
    label: "Groq",
    shortLabel: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "llama-3.3-70b-versatile",
    keyPlaceholder: "gsk_...",
    docsHint: "Forwards to api.groq.com/openai/v1",
  },
  deepseek: {
    id: "deepseek",
    label: "DeepSeek",
    shortLabel: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    defaultModel: "deepseek-chat",
    keyPlaceholder: "sk-...",
    docsHint: "Forwards to api.deepseek.com/v1",
  },
  custom: {
    id: "custom",
    label: "Custom OpenAI-Compatible",
    shortLabel: "Custom",
    baseUrl: "",
    defaultModel: "gpt-4o-mini",
    keyPlaceholder: "your-upstream-api-key",
    docsHint: "Must be HTTPS in production (private IPs blocked against SSRF)",
  },
};

export const PROVIDER_LIST: ProviderPreset[] = [
  PROVIDER_PRESETS.openai,
  PROVIDER_PRESETS.openrouter,
  PROVIDER_PRESETS.groq,
  PROVIDER_PRESETS.deepseek,
  PROVIDER_PRESETS.custom,
];

function isPrivateOrMetadataHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");

  if (
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "metadata.google.internal" ||
    host === "169.254.169.254"
  ) {
    return true;
  }

  // IPv4 private / link-local / CGNAT / multicast checks
  const ipv4Match = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    ) {
      return true;
    }
  }

  // IPv6 unique local / link-local
  if (host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80")) {
    return true;
  }

  return false;
}

export function allowLocalUpstream(): boolean {
  return (
    process.env.AGENTGATE_ALLOW_LOCAL_UPSTREAM === "true" ||
    process.env.NODE_ENV !== "production"
  );
}

export function validateUpstreamBaseUrl(
  rawUrl: string,
  options?: { allowLocal?: boolean }
): { ok: true; normalized: string } | { ok: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, error: "Custom upstream URL is required." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: "Enter a valid URL (e.g. https://api.example.com/v1)." };
  }

  const isLocalHost =
    parsed.hostname === "127.0.0.1" ||
    parsed.hostname === "localhost" ||
    parsed.hostname === "[::1]";
  const canUseLocal = options?.allowLocal ?? allowLocalUpstream();

  if (parsed.protocol !== "https:" && !(parsed.protocol === "http:" && isLocalHost && canUseLocal)) {
    return {
      ok: false,
      error: "Custom upstream URL must use HTTPS.",
    };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      error: "Embedded credentials in upstream URL are not allowed.",
    };
  }

  if (isPrivateOrMetadataHost(parsed.hostname) && !(isLocalHost && canUseLocal)) {
    return {
      ok: false,
      error: "Private, loopback, and cloud-metadata addresses are blocked for security.",
    };
  }

  // Strip trailing slashes for consistent path joining
  const normalized = parsed.toString().replace(/\/+$/, "");
  return { ok: true, normalized };
}

export function resolveChatCompletionsEndpoint(
  provider: ProviderId,
  customBaseUrl: string | null
): { ok: true; endpoint: string } | { ok: false; error: string } {
  if (provider !== "custom") {
    const preset = PROVIDER_PRESETS[provider];
    return { ok: true, endpoint: `${preset.baseUrl}/chat/completions` };
  }

  if (!customBaseUrl) {
    return { ok: false, error: "Custom provider requires an upstream_base_url." };
  }

  const validated = validateUpstreamBaseUrl(customBaseUrl);
  if (!validated.ok) {
    return validated;
  }

  const base = validated.normalized;
  if (base.endsWith("/chat/completions")) {
    return { ok: true, endpoint: base };
  }
  return { ok: true, endpoint: `${base}/chat/completions` };
}
