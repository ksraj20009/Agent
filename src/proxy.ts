import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const pathname = request.nextUrl.pathname;
  const protectedPrefixes = ["/dashboard", "/agents", "/workflows", "/approvals", "/ledger"];
  const isProtected = protectedPrefixes.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  if (!url || !anonKey) {
    if (process.env.NODE_ENV === "production" && isProtected) {
      return new NextResponse("Authentication service unavailable.", {
        status: 503,
        headers: {
          "X-Protected-By": "KillLatch-Firewall",
          "X-KillLatch-Auth-Firewall": "MISCONFIGURED",
          "Cache-Control": "no-store",
        },
      });
    }
    return supabaseResponse;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isProtected) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    const redirectRes = NextResponse.redirect(loginUrl);
    redirectRes.headers.set("X-Protected-By", "KillLatch-Firewall");
    redirectRes.headers.set("X-KillLatch-Auth-Firewall", "REDIRECT_UNAUTH");
    return redirectRes;
  }

  if (user && pathname === "/login") {
    const dashUrl = request.nextUrl.clone();
    dashUrl.pathname = "/dashboard";
    dashUrl.searchParams.delete("next");
    return NextResponse.redirect(dashUrl);
  }

  supabaseResponse.headers.set("X-Protected-By", "KillLatch-Firewall");
  supabaseResponse.headers.set("X-KillLatch-Auth-Firewall", "ACTIVE");
  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match page routes only; exclude runtime proxy API (/api/v1/* and /api/v1beta/*),
     * static assets, image optimizer, and favicons.
     */
    "/((?!api/v1(?:/|beta/)|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
