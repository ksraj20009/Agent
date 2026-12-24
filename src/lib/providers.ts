import type { ProviderId } from "./types";

export interface ProviderPreset {
  id: ProviderId;
  label: string;
  shortLabel: string;
  baseUrl: string;
  nativeProtocol: "openai" | "anthropic" | "gemini";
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
    nativeProtocol: "openai",
    defaultModel: "gpt-4o-mini",
    keyPlaceholder: "sk-proj-...",
    docsHint: "Chat Completions & Responses API -> api.openai.com/v1",
  },
  anthropic: {
    id: "anthropic",
    label: "Anthropic (Claude)",
    shortLabel: "Anthropic",
    baseUrl: "https://api.anthropic.com/v1",
    nativeProtocol: "anthropic",
    defaultModel: "claude-sonnet-4-20250514",
    keyPlaceholder: "sk-ant-api03-...",
    docsHint: "Native Claude Messages -> api.anthropic.com/v1/messages",
  },
  gemini: {
    id: "gemini",
    label: "Google Gemini",
    shortLabel: "Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    nativeProtocol: "gemini",
    defaultModel: "gemini-2.5-flash",
    keyPlaceholder: "AIza...",
    docsHint: "Native Gemini v1beta & OpenAI-compatible proxy",
  },
  openrouter: {
    id: "openrouter",
    label: "OpenRouter (300+ Models)",
    shortLabel: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    nativeProtocol: "openai",
    defaultModel: "openai/gpt-4o-mini",
    keyPlaceholder: "sk-or-v1-...",
    docsHint: "Single gateway to 300+ LLMs via openrouter.ai/api/v1",
  },
  groq: {
    id: "groq",
    label: "Groq",
    shortLabel: "Groq",
    baseUrl: "https://api.groq.com/openai/v1",
    nativeProtocol: "openai",
    defaultModel: "llama-3.3-70b-versatile",
    keyPlaceholder: "gsk_...",
    docsHint: "Ultra-fast inference -> api.groq.com/openai/v1",
  },
  deepseek: {
    id: "deepseek",
    label: "DeepSeek",
    shortLabel: "DeepSeek",
    baseUrl: "https://api.deepseek.com/v1",
    nativeProtocol: "openai",
    defaultModel: "deepseek-chat",
    keyPlaceholder: "sk-...",
    docsHint: "Forwards to api.deepseek.com/v1",
  },
  mistral: {
    id: "mistral",
    label: "Mistral AI",
    shortLabel: "Mistral",
    baseUrl: "https://api.mistral.ai/v1",
    nativeProtocol: "openai",
    defaultModel: "mistral-small-latest",
    keyPlaceholder: "mistral-...",
    docsHint: "Forwards to api.mistral.ai/v1",
  },
  xai: {
    id: "xai",
    label: "xAI (Grok)",
    shortLabel: "xAI",
    baseUrl: "https://api.x.ai/v1",
    nativeProtocol: "openai",
    defaultModel: "grok-3-mini-beta",
    keyPlaceholder: "xai-...",
    docsHint: "Forwards to api.x.ai/v1",
  },
  together: {
    id: "together",
    label: "Together AI",
    shortLabel: "Together",
    baseUrl: "https://api.together.xyz/v1",
    nativeProtocol: "openai",
    defaultModel: "meta-llama/Llama-3.3-70B-Instruct-Turbo",
    keyPlaceholder: "tgp_v1_...",
    docsHint: "Open-weights hosting -> api.together.xyz/v1",
  },
  fireworks: {
    id: "fireworks",
    label: "Fireworks AI",
    shortLabel: "Fireworks",
    baseUrl: "https://api.fireworks.ai/inference/v1",
    nativeProtocol: "openai",
    defaultModel: "accounts/fireworks/models/llama-v3p3-70b-instruct",
    keyPlaceholder: "fw_...",
    docsHint: "Fast open-model API -> api.fireworks.ai/inference/v1",
  },
  perplexity: {
    id: "perplexity",
    label: "Perplexity Sonar",
    shortLabel: "Perplexity",
    baseUrl: "https://api.perplexity.ai",
    nativeProtocol: "openai",
    defaultModel: "sonar",
    keyPlaceholder: "pplx-...",
    docsHint: "Web-grounded search LLMs -> api.perplexity.ai",
  },
  cerebras: {
    id: "cerebras",
    label: "Cerebras",
    shortLabel: "Cerebras",
    baseUrl: "https://api.cerebras.ai/v1",
    nativeProtocol: "openai",
    defaultModel: "llama-3.3-70b",
    keyPlaceholder: "csk-...",
    docsHint: "Wafer-scale inference -> api.cerebras.ai/v1",
  },
  cohere: {
    id: "cohere",
    label: "Cohere",
    shortLabel: "Cohere",
    baseUrl: "https://api.cohere.ai/compatibility/v1",
    nativeProtocol: "openai",
    defaultModel: "command-a-03-2025",
    keyPlaceholder: "cohere-...",
    docsHint: "OpenAI-compat endpoint -> api.cohere.ai/compatibility/v1",
  },
  custom: {
    id: "custom",
    label: "Custom Endpoint (Ollama / vLLM / LiteLLM / Azure)",
    shortLabel: "Custom",
    baseUrl: "",
    nativeProtocol: "openai",
    defaultModel: "gpt-4o-mini",
    keyPlaceholder: "your-upstream-api-key",
    docsHint: "Any HTTPS OpenAI/Anthropic/Gemini-compatible URL (SSRF-guarded)",
  },
};

export const PROVIDER_LIST: ProviderPreset[] = Object.values(PROVIDER_PRESETS);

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
    return { ok: false, error: "URL is required." };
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
    return { ok: false, error: "URL must use HTTPS." };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: "Embedded credentials in URL are not allowed." };
  }

  if (isPrivateOrMetadataHost(parsed.hostname) && !(isLocalHost && canUseLocal)) {
    return {
      ok: false,
      error: "Private, loopback, and cloud-metadata addresses are blocked for security.",
    };
  }

  return { ok: true, normalized: parsed.toString().replace(/\/+$/, "") };
}

function resolveWithSuffix(
  provider: ProviderId,
  customBaseUrl: string | null,
  suffix: string
): { ok: true; endpoint: string } | { ok: false; error: string } {
  if (provider !== "custom") {
    const preset = PROVIDER_PRESETS[provider];
    if (provider === "gemini" && suffix === "/chat/completions") {
      return { ok: true, endpoint: `${preset.baseUrl}/openai/chat/completions` };
    }
    return { ok: true, endpoint: `${preset.baseUrl}${suffix}` };
  }

  if (!customBaseUrl) {
    return { ok: false, error: "Custom provider requires an upstream_base_url." };
  }

  const validated = validateUpstreamBaseUrl(customBaseUrl);
  if (!validated.ok) return validated;

  const base = validated.normalized;
  if (base.endsWith(suffix)) return { ok: true, endpoint: base };
  return { ok: true, endpoint: `${base}${suffix}` };
}

export function resolveChatCompletionsEndpoint(
  provider: ProviderId,
  customBaseUrl: string | null
) {
  return resolveWithSuffix(provider, customBaseUrl, "/chat/completions");
}

export function resolveResponsesEndpoint(
  provider: ProviderId,
  customBaseUrl: string | null
) {
  return resolveWithSuffix(provider, customBaseUrl, "/responses");
}

export function resolveAnthropicMessagesEndpoint(
  provider: ProviderId,
  customBaseUrl: string | null
) {
  if (provider === "custom" && customBaseUrl) {
    return resolveWithSuffix(provider, customBaseUrl, "/messages");
  }
  return { ok: true as const, endpoint: "https://api.anthropic.com/v1/messages" };
}

export function resolveGeminiEndpoint(
  provider: ProviderId,
  customBaseUrl: string | null,
  modelPath: string
): { ok: true; endpoint: string } | { ok: false; error: string } {
  const safePath = modelPath.replace(/^\/+/, "");
  if (provider === "custom" && customBaseUrl) {
    const validated = validateUpstreamBaseUrl(customBaseUrl);
    if (!validated.ok) return validated;
    return { ok: true, endpoint: `${validated.normalized}/models/${safePath}` };
  }
  return {
    ok: true,
    endpoint: `https://generativelanguage.googleapis.com/v1beta/models/${safePath}`,
  };
}
