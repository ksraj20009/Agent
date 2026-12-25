import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const errorDesc = searchParams.get("error_description") ?? searchParams.get("error");
  const next = searchParams.get("next") ?? "/dashboard";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";

  if (errorDesc && !code && !tokenHash) {
    return NextResponse.redirect(
      `${origin}/login?error=auth_callback_failed&detail=${encodeURIComponent(errorDesc.slice(0, 180))}`
    );
  }

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
    return NextResponse.redirect(
      `${origin}/login?error=auth_callback_failed&detail=${encodeURIComponent(error.message.slice(0, 180))}`
    );
  }

  if (tokenHash && type) {
    const validType = type as "magiclink" | "email" | "signup" | "recovery" | "invite" | "email_change";
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: validType,
    });
    if (!error) {
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
    return NextResponse.redirect(
      `${origin}/login?error=auth_callback_failed&detail=${encodeURIComponent(error.message.slice(0, 180))}`
    );
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
