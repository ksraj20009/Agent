import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return NextResponse.json({ total_requests: 0, total_blocked: 0, total_cached: 0, est_saved_usd: 0, public_agents: 0 });
  }

  try {
    const sb = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data, error } = await sb.rpc("get_public_global_stats");
    if (error || !data) {
      return NextResponse.json({ total_requests: 0, total_blocked: 0, total_cached: 0, est_saved_usd: 0, public_agents: 0 });
    }
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
        "X-Protected-By": "AgentGate-Firewall",
      },
    });
  } catch {
    return NextResponse.json({ total_requests: 0, total_blocked: 0, total_cached: 0, est_saved_usd: 0, public_agents: 0 });
  }
}
