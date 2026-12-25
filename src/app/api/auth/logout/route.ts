import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logAuditEvent } from "@/lib/audit";
import { applyAuthFirewallHeaders, extractClientIp } from "@/lib/auth-firewall";

function isAllowedLogoutOrigin(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite.toLowerCase() === "cross-site") return false;

  const originHeader = request.headers.get("origin");
  if (!originHeader) return true;

  const allowedOrigins = new Set<string>();
  try {
    allowedOrigins.add(new URL(request.url).origin);
  } catch {
    // ignore malformed request URL
  }
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      allowedOrigins.add(new URL(configured).origin);
    } catch {
      // ignore malformed env URL
    }
  }
  try {
    return allowedOrigins.has(new URL(originHeader).origin);
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!isAllowedLogoutOrigin(request)) {
    const forbidden = NextResponse.json(
      { error: "Forbidden cross-origin logout request." },
      { status: 403 }
    );
    return applyAuthFirewallHeaders(forbidden, "BLOCKED", "AUTH_CSRF_ORIGIN_BLOCKED");
  }

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await logAuditEvent(supabase, {
        userId: user.id,
        action: "AUTH_LOGOUT",
        targetType: "auth",
        targetId: user.id,
        targetName: user.email ?? "account",
        metadata: { ip: extractClientIp(request) },
      });
    }
    await supabase.auth.signOut();
  } catch {
    // ensure logout succeeds cleanly even if session already expired
  }

  const res = NextResponse.json({
    ok: true,
    signed_out: true,
    protected_by: "KillLatch-Firewall",
  });
  res.headers.set("Clear-Site-Data", '"cookies", "storage"');
  return applyAuthFirewallHeaders(res, "ALLOWED", "AUTH_LOGOUT");
}
