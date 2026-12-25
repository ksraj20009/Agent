import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { logAuditEvent } from "@/lib/audit";
import { applyAuthFirewallHeaders, extractClientIp } from "@/lib/auth-firewall";

export async function POST(request: Request) {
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
    protected_by: "AgentGate-Firewall",
  });
  res.headers.set("Clear-Site-Data", '"cookies", "storage"');
  return applyAuthFirewallHeaders(res, "ALLOWED", "AUTH_LOGOUT");
}
