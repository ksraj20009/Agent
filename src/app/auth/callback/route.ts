import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

function sanitizeNextPath(rawNext: string | null, origin: string): string {
  const fallback = "/dashboard";
  if (!rawNext || rawNext.length > 512) return fallback;
  if (/[\r\n\t\0]/.test(rawNext)) return fallback;
  if (!rawNext.startsWith("/") || /^\/[\\/]/.test(rawNext)) return fallback;
  try {
    const resolved = new URL(rawNext, origin);
    if (resolved.origin !== origin) return fallback;
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return fallback;
  }
}

const VALID_OTP_TYPES = new Set([
  "magiclink",
  "email",
  "signup",
  "recovery",
  "invite",
  "email_change",
] as const);

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const errorDesc = searchParams.get("error_description") ?? searchParams.get("error");
  const safeNext = sanitizeNextPath(searchParams.get("next"), origin);

  if (errorDesc && !code && !tokenHash) {
    return NextResponse.redirect(
      `${origin}/login?error=auth_callback_failed&detail=${encodeURIComponent(errorDesc.slice(0, 120))}`
    );
  }

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
    return NextResponse.redirect(
      `${origin}/login?error=auth_callback_failed&detail=${encodeURIComponent(error.message.slice(0, 120))}`
    );
  }

  if (tokenHash && type && VALID_OTP_TYPES.has(type as "magiclink" | "email" | "signup" | "recovery" | "invite" | "email_change")) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as "magiclink" | "email" | "signup" | "recovery" | "invite" | "email_change",
    });
    if (!error) {
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
    return NextResponse.redirect(
      `${origin}/login?error=auth_callback_failed&detail=${encodeURIComponent(error.message.slice(0, 120))}`
    );
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
