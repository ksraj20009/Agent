import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { logAuditEvent } from "@/lib/audit";
import {
  applyAuthFirewallHeaders,
  checkAuthFirewall,
  extractClientIp,
} from "@/lib/auth-firewall";

const bodySchema = z.object({
  email: z.string().max(300),
  action: z.enum(["signin", "signup", "magic", "otp", "reset", "resend"]).default("signin"),
  event: z.enum(["preflight", "login_success"]).optional().default("preflight"),
});

export async function POST(request: Request) {
  const raw = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    return applyAuthFirewallHeaders(
      NextResponse.json(
        { allowed: false, code: "AGENTGATE_AUTH_INVALID_PAYLOAD", message: "Invalid auth check payload." },
        { status: 400 }
      ),
      "BLOCKED",
      "AGENTGATE_AUTH_INVALID_PAYLOAD"
    );
  }

  // Record successful login event in audit trail when user session is active
  if (parsed.data.event === "login_success") {
    try {
      const supabase = await createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await logAuditEvent(supabase, {
          userId: user.id,
          action: "AUTH_LOGIN_SUCCESS",
          targetType: "auth",
          targetId: user.id,
          targetName: user.email ?? "account",
          metadata: { method: parsed.data.action, ip: extractClientIp(request) },
        });
      }
    } catch {
      // non-blocking
    }
    return applyAuthFirewallHeaders(
      NextResponse.json({ ok: true, brand: "AgentWall", protected_by: "AgentWall-Firewall" }),
      "ALLOWED",
      "AUTH_LOGIN_SUCCESS"
    );
  }

  const verdict = checkAuthFirewall({
    ip: extractClientIp(request),
    email: parsed.data.email,
    action: parsed.data.action,
  });

  const res = NextResponse.json(
    {
      allowed: verdict.allowed,
      code: verdict.code,
      message: verdict.message,
      remaining: verdict.remaining,
      brand: "AgentWall",
      protected_by: "AgentWall-Firewall",
    },
    { status: verdict.httpStatus }
  );

  return applyAuthFirewallHeaders(
    res,
    verdict.allowed ? "ALLOWED" : "BLOCKED",
    verdict.code,
    verdict.retryAfterSeconds
  );
}
