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

function parseIpv4Octets(ip: string): [number, number, number, number] | null {
  const match = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!match) return null;
  const parts = [match[1], match[2], match[3], match[4]].map(Number);
  if (parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return [parts[0], parts[1], parts[2], parts[3]];
}

function isBlockedIpv4Octets([a, b, c]: [number, number, number, number]): boolean {
  return (
    a === 0 || // 0.0.0.0/8 ("this network")
    a === 10 || // 10.0.0.0/8 (RFC1918)
    a === 127 || // 127.0.0.0/8 (loopback)
    (a === 100 && b >= 64 && b <= 127) || // 100.64.0.0/10 (CGNAT)
    (a === 169 && b === 254) || // 169.254.0.0/16 (link-local & cloud metadata)
    (a === 172 && b >= 16 && b <= 31) || // 172.16.0.0/12 (RFC1918)
    (a === 192 && b === 0 && c === 0) || // 192.0.0.0/24 (IETF protocol assignments)
    (a === 192 && b === 0 && c === 2) || // 192.0.2.0/24 (TEST-NET-1)
    (a === 192 && b === 168) || // 192.168.0.0/16 (RFC1918)
    (a === 198 && (b === 18 || b === 19)) || // 198.18.0.0/15 (benchmarking)
    (a === 198 && b === 51 && c === 100) || // 198.51.100.0/24 (TEST-NET-2)
    (a === 203 && b === 0 && c === 113) || // 203.0.113.0/24 (TEST-NET-3)
    a >= 224 // 224.0.0.0/4 multicast + 240.0.0.0/4 reserved/broadcast
  );
}

function parseIpv6Hextets(raw: string): number[] | null {
  let s = raw.toLowerCase().replace(/^\[|\]$/g, "");
  const zoneIdx = s.indexOf("%");
  if (zoneIdx !== -1) s = s.slice(0, zoneIdx);
  if (!s.includes(":")) return null;

  // Expand trailing embedded IPv4 dotted-quad (e.g. ::ffff:169.254.169.254)
  const lastColon = s.lastIndexOf(":");
  const tail = s.slice(lastColon + 1);
  if (tail.includes(".")) {
    const v4 = parseIpv4Octets(tail);
    if (!v4) return null;
    const h1 = ((v4[0] << 8) | v4[1]).toString(16);
    const h2 = ((v4[2] << 8) | v4[3]).toString(16);
    s = `${s.slice(0, lastColon + 1)}${h1}:${h2}`;
  }

  const dblParts = s.split("::");
  if (dblParts.length > 2) return null;

  const parseGroup = (part: string): number[] | null => {
    if (!part) return [];
    const tokens = part.split(":");
    const out: number[] = [];
    for (const tok of tokens) {
      if (!/^[0-9a-f]{1,4}$/.test(tok)) return null;
      out.push(parseInt(tok, 16));
    }
    return out;
  };

  if (dblParts.length === 2) {
    const left = parseGroup(dblParts[0]);
    const right = parseGroup(dblParts[1]);
    if (!left || !right || left.length + right.length >= 8) return null;
    const zeros = new Array<number>(8 - left.length - right.length).fill(0);
    return [...left, ...zeros, ...right];
  }

  const groups = parseGroup(s);
  return groups && groups.length === 8 ? groups : null;
}

function hextetsToIpv4(hi: number, lo: number): [number, number, number, number] {
  return [(hi >> 8) & 0xff, hi & 0xff, (lo >> 8) & 0xff, lo & 0xff];
}

export function normalizeHostname(hostname: string): string {
  let host = hostname.trim().toLowerCase().replace(/^\[|\]$/g, "");
  const zoneIdx = host.indexOf("%");
  if (zoneIdx !== -1) host = host.slice(0, zoneIdx);
  return host.replace(/\.+$/, "");
}

export function isPrivateOrReservedIp(rawIp: string): boolean {
  const host = normalizeHostname(rawIp);
  const v4 = parseIpv4Octets(host);
  if (v4) return isBlockedIpv4Octets(v4);

  const h = parseIpv6Hextets(host);
  if (!h) return false;

  const allZeroFirst5 = h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0;
  // :: (unspecified) and ::1 (loopback)
  if (allZeroFirst5 && h[5] === 0 && h[6] === 0 && (h[7] === 0 || h[7] === 1)) {
    return true;
  }
  // ::ffff:0:0/96 (IPv4-mapped IPv6)
  if (allZeroFirst5 && h[5] === 0xffff) {
    return isBlockedIpv4Octets(hextetsToIpv4(h[6], h[7]));
  }
  // ::/96 (deprecated IPv4-compatible IPv6)
  if (allZeroFirst5 && h[5] === 0) {
    return isBlockedIpv4Octets(hextetsToIpv4(h[6], h[7]));
  }
  // 64:ff9b::/96 & 64:ff9b:1::/48 (NAT64)
  if (h[0] === 0x0064 && h[1] === 0xff9b && ((h[2] === 0 && h[3] === 0 && h[4] === 0 && h[5] === 0) || h[2] === 1)) {
    return isBlockedIpv4Octets(hextetsToIpv4(h[6], h[7])) || true;
  }
  // 2002::/16 (6to4 embedding IPv4 in hextets 1..2)
  if (h[0] === 0x2002) {
    return isBlockedIpv4Octets(hextetsToIpv4(h[1], h[2]));
  }
  // 100::/64 (discard-only)
  if (h[0] === 0x0100 && h[1] === 0 && h[2] === 0 && h[3] === 0) return true;
  // fc00::/7 (Unique Local Address)
  if ((h[0] & 0xfe00) === 0xfc00) return true;
  // fe80::/10 (Link-local)
  if ((h[0] & 0xffc0) === 0xfe80) return true;
  // fec0::/10 (Deprecated site-local)
  if ((h[0] & 0xffc0) === 0xfec0) return true;
  // ff00::/8 (Multicast)
  if ((h[0] & 0xff00) === 0xff00) return true;

  return false;
}

const BLOCKED_HOST_SUFFIXES = [
  ".localhost",
  ".local",
  ".internal",
  ".home.arpa",
  ".nip.io",
  ".sslip.io",
  ".xip.io",
  ".localtest.me",
  ".lvh.me",
];

const BLOCKED_EXACT_HOSTS = new Set([
  "localhost",
  "localtest.me",
  "lvh.me",
  "metadata",
  "metadata.google.internal",
  "metadata.goog",
]);

export function isPrivateOrMetadataHost(hostname: string): boolean {
  const host = normalizeHostname(hostname);
  if (!host) return true;

  if (BLOCKED_EXACT_HOSTS.has(host)) return true;
  if (BLOCKED_HOST_SUFFIXES.some((suffix) => host.endsWith(suffix))) return true;

  return isPrivateOrReservedIp(host);
}

export function isAllowedLocalHost(hostname: string): boolean {
  const host = normalizeHostname(hostname);
  return host === "localhost" || host === "127.0.0.1" || host === "::1";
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

  const isLocalHost = isAllowedLocalHost(parsed.hostname);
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

const GEMINI_SEGMENT_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}(?::[a-zA-Z]{1,40})?$/;

export function validateGeminiModelPath(
  modelPath: string
): { ok: true; path: string } | { ok: false; error: string } {
  const cleaned = modelPath.replace(/^\/+/, "");
  if (!cleaned || cleaned.length > 200) {
    return { ok: false, error: "Invalid Gemini model path." };
  }
  if (
    cleaned.includes("..") ||
    cleaned.includes("\\") ||
    cleaned.includes("?") ||
    cleaned.includes("#") ||
    cleaned.includes("%") ||
    /[\x00-\x1f\x7f\s]/.test(cleaned)
  ) {
    return { ok: false, error: "Gemini model path contains disallowed characters." };
  }

  const segments = cleaned.split("/");
  if (segments.length > 3 || segments.some((seg) => !seg || !GEMINI_SEGMENT_RE.test(seg))) {
    return { ok: false, error: "Invalid Gemini model path segment." };
  }

  return { ok: true, path: segments.join("/") };
}

export function resolveGeminiEndpoint(
  provider: ProviderId,
  customBaseUrl: string | null,
  modelPath: string
): { ok: true; endpoint: string } | { ok: false; error: string } {
  const pathCheck = validateGeminiModelPath(modelPath);
  if (!pathCheck.ok) return pathCheck;

  if (provider === "custom" && customBaseUrl) {
    const validated = validateUpstreamBaseUrl(customBaseUrl);
    if (!validated.ok) return validated;
    return { ok: true, endpoint: `${validated.normalized}/models/${pathCheck.path}` };
  }
  return {
    ok: true,
    endpoint: `https://generativelanguage.googleapis.com/v1beta/models/${pathCheck.path}`,
  };
}
