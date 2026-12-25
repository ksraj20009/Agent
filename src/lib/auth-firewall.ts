import { NextResponse } from "next/server";

// Lightweight in-memory sliding-window brute-force limiter (per serverless instance)
// Separate per-IP and per-email buckets prevent both IP rotation and email-spray bypasses.
const ipAttempts = new Map<string, number[]>();
const emailAttempts = new Map<string, number[]>();
const WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const MAX_EMAIL_ATTEMPTS = 10;
const MAX_IP_ATTEMPTS = 20;

const AUTH_INJECTION_PATTERNS: RegExp[] = [
  /('|"|;|\-\-)\s*(?:or|and|union|drop|select|delete|insert)\b/i,
  /<script\b|javascript:|onerror\s*=|onload\s*=/i,
  /\0/,
];

function sanitizeIp(raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().slice(0, 64);
  if (!trimmed || !/^[a-fA-F0-9.:]+$/.test(trimmed)) return null;
  return trimmed;
}

export function extractClientIp(request: Request): string {
  // Prefer platform-set headers that clients cannot spoof on edge networks
  const vercelIp = request.headers.get("x-vercel-forwarded-for")?.split(",")[0];
  const validVercel = sanitizeIp(vercelIp ?? null);
  if (validVercel) return validVercel;

  const cfIp = sanitizeIp(request.headers.get("cf-connecting-ip"));
  if (cfIp) return cfIp;

  const realIp = sanitizeIp(request.headers.get("x-real-ip"));
  if (realIp) return realIp;

  // Fall back to rightmost X-Forwarded-For entry (nearest proxy hop), not spoofable leftmost entry
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) {
    const parts = fwd.split(",").map((p) => sanitizeIp(p)).filter((p): p is string => Boolean(p));
    if (parts.length > 0) return parts[parts.length - 1];
  }
  return "unknown";
}

function pruneMap(map: Map<string, number[]>, now: number) {
  if (map.size <= 500) return;
  for (const [k, list] of map.entries()) {
    const alive = list.filter((ts) => now - ts < WINDOW_MS);
    if (alive.length === 0) map.delete(k);
    else map.set(k, alive);
  }
}

export function checkAuthFirewall(params: {
  ip: string;
  email: string;
  action: "signin" | "signup" | "magic";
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
      remaining: MAX_EMAIL_ATTEMPTS,
    };
  }

  // 3. Separate sliding-window buckets: per-IP and per-email
  const now = Date.now();
  const ipKey = `ip:${params.ip}:${params.action}`;
  const emailKey = `email:${params.action}:${cleanEmail}`;

  const recentIp = (ipAttempts.get(ipKey) ?? []).filter((ts) => now - ts < WINDOW_MS);
  const recentEmail = (emailAttempts.get(emailKey) ?? []).filter((ts) => now - ts < WINDOW_MS);

  const ipExceeded = recentIp.length >= MAX_IP_ATTEMPTS;
  const emailExceeded = recentEmail.length >= MAX_EMAIL_ATTEMPTS;

  if (ipExceeded || emailExceeded) {
    const ipRetry = ipExceeded ? Math.max(1, Math.ceil((WINDOW_MS - (now - recentIp[0])) / 1000)) : 0;
    const emailRetry = emailExceeded ? Math.max(1, Math.ceil((WINDOW_MS - (now - recentEmail[0])) / 1000)) : 0;
    const retryAfter = Math.max(1, ipRetry, emailRetry);
    return {
      allowed: false,
      httpStatus: 429,
      code: "AGENTGATE_AUTH_RATE_LIMITED",
      message: `Too many ${params.action} attempts. Firewall paused requests for ${retryAfter}s.`,
      remaining: 0,
      retryAfterSeconds: retryAfter,
    };
  }

  recentIp.push(now);
  recentEmail.push(now);
  ipAttempts.set(ipKey, recentIp);
  emailAttempts.set(emailKey, recentEmail);

  pruneMap(ipAttempts, now);
  pruneMap(emailAttempts, now);

  return {
    allowed: true,
    httpStatus: 200,
    code: "AGENTGATE_AUTH_ALLOWED",
    message: "Auth request cleared by KillLatch Auth Firewall.",
    remaining: Math.max(
      0,
      Math.min(MAX_IP_ATTEMPTS - recentIp.length, MAX_EMAIL_ATTEMPTS - recentEmail.length)
    ),
  };
}

export function applyAuthFirewallHeaders(response: NextResponse, status: "ALLOWED" | "BLOCKED", rule?: string, retryAfter?: number) {
  response.headers.set("X-Protected-By", "KillLatch-Firewall");
  response.headers.set("X-KillLatch-Auth-Firewall", status);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  if (rule) response.headers.set("X-KillLatch-Rule", rule);
  if (retryAfter && retryAfter > 0) response.headers.set("Retry-After", String(retryAfter));
  return response;
}
