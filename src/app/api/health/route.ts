import { NextResponse } from "next/server";
import { buildAgentGateHeaders } from "@/lib/proxy-headers";
import { PROTECTED_BY_HEADER, SITE_NAME } from "@/lib/site";

export async function GET() {
  const headers = buildAgentGateHeaders({
    status: "ALLOWED",
    spendUsd: 0,
  });

  return NextResponse.json(
    {
      service: SITE_NAME,
      status: "ok",
      protected_by: PROTECTED_BY_HEADER,
      safe_mode: "HUMAN-IN-LOOP-BYOK",
      version: "6.1.0",
      protocols: 6,
      providers: 14,
      supabase_configured: Boolean(
        process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      ),
      timestamp: new Date().toISOString(),
    },
    { status: 200, headers }
  );
}
