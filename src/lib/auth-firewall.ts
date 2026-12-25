import { NextResponse } from "next/server";

// Lightweight in-memory sliding-window brute-force limiter (per serverless instance)
// Keyed by IP + action/email to stop credential stuffing & rapid auth abuse.
const attempts = new Map<string, number[]>();
const WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const MAX_ATTEMPTS = 10;

export type AuthFirewallAction = "signin" | "signup" | "magic" | "otp" | "reset" | "resend";

const AUTH_INJECTION_PATTERNS: RegExp[] = [
  /('|"|;|\-\-)\s*(?:or|and|union|drop|select|delete|insert)\b/i,
  /<script\b|javascript:|onerror\s*=|onload\s*=/i,
  /\0/,
];

export function extractClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim().slice(0, 64);
  return request.headers.get("x-real-ip")?.trim().slice(0, 64) || "unknown";
}

export function checkAuthFirewall(params: {
  ip: string;
  email: string;
  action: AuthFirewallAction;
}): {
  allowed: boolean;
  httpStatus: number;
  code: string;
  message: string;
  remaining: number;
  retryAfterSeconds?: number;
} {
  const cleanEmail = params.email.trim().toLowerCase();

  // 1. Payload injection / XSS guard on auth inputs
  for (const rx of AUTH_INJECTION_PATTERNS) {
    if (rx.test(params.email)) {
      return {
        allowed: false,
        httpStatus: 403,
        code: "AGENTGATE_AUTH_INJECTION_BLOCKED",
        message: "Blocked suspicious payload detected in authentication input.",
        remaining: 0,
      };
    }
  }

  // 2. Basic email format sanity check
  if (cleanEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return {
      allowed: false,
      httpStatus: 400,
      code: "AGENTGATE_AUTH_INVALID_EMAIL",
      message: "Enter a valid email address.",
      remaining: MAX_ATTEMPTS,
    };
  }

  // 3. Sliding-window rate limit (IP + email)
  const now = Date.now();
  const key = `${params.ip}:${params.action}:${cleanEmail}`;
  const recent = (attempts.get(key) ?? []).filter((ts) => now - ts < WINDOW_MS);

  if (recent.length >= MAX_ATTEMPTS) {
    const oldest = recent[0];
    const retryAfter = Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000));
    return {
      allowed: false,
      httpStatus: 429,
      code: "AGENTGATE_AUTH_RATE_LIMITED",
      message: `Too many ${params.action} attempts. AgentWall Auth Firewall paused this address for ${retryAfter}s.`,
      remaining: 0,
      retryAfterSeconds: retryAfter,
    };
  }

  recent.push(now);
  attempts.set(key, recent);

  // Prune stale keys periodically
  if (attempts.size > 500) {
    for (const [k, list] of attempts.entries()) {
      const alive = list.filter((ts) => now - ts < WINDOW_MS);
      if (alive.length === 0) attempts.delete(k);
      else attempts.set(k, alive);
    }
  }

  return {
    allowed: true,
    httpStatus: 200,
    code: "AGENTGATE_AUTH_ALLOWED",
    message: "Auth request cleared by AgentWall Auth Firewall.",
    remaining: Math.max(0, MAX_ATTEMPTS - recent.length),
  };
}

export function applyAuthFirewallHeaders(
  response: NextResponse,
  status: "ALLOWED" | "BLOCKED",
  rule?: string,
  retryAfter?: number
) {
  response.headers.set("X-Protected-By", "AgentWall-Firewall");
  response.headers.set("X-AgentWall-Auth-Firewall", status);
  response.headers.set("X-AgentGate-Auth-Firewall", status);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  if (rule) {
    response.headers.set("X-AgentWall-Rule", rule);
    response.headers.set("X-AgentGate-Rule", rule);
  }
  if (retryAfter && retryAfter > 0) response.headers.set("Retry-After", String(retryAfter));
  return response;
}
