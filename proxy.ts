import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import createMiddleware from "next-intl/middleware";
import { routing } from "@/lib/i18n/routing";
import { isStaffRole, toRole } from "@/lib/auth/roles";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { isSupabaseConfigured, supabasePublishableKey, supabaseCookieOptions, supabaseUrl } from "@/lib/supabase/config";

const handleI18nRouting = createMiddleware(routing);

function stripLocale(pathname: string): { locale: string; rest: string } {
  const match = pathname.match(/^\/sv(\/|$)/);
  if (!match) return { locale: routing.defaultLocale, rest: pathname };
  const rest = pathname.slice(3) || "/";
  return { locale: "sv", rest };
}

function localize(pathname: string, locale: string) {
  return locale === routing.defaultLocale ? pathname : `/${locale}${pathname}`;
}

function redirectTo(request: NextRequest, pathname: string, locale: string, redirect?: string) {
  const url = request.nextUrl.clone();
  url.pathname = localize(pathname, locale);
  url.search = "";
  if (redirect) url.searchParams.set("redirect", redirect);
  return NextResponse.redirect(url);
}

// Carries refreshed session cookies over to a redirect response.
function withCookies(target: NextResponse, source: NextResponse) {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));
  return target;
}

export async function proxy(request: NextRequest) {
  const { locale, rest } = stripLocale(request.nextUrl.pathname);
  const isPortal = rest.startsWith("/portal");
  const isCrm = rest.startsWith("/crm");
  const isMfa = rest.startsWith("/mfa");
  const isProtected = isPortal || isCrm || isMfa;
  // A page load of the login form while signed in goes straight on. Only GET:
  // the sign-in server action (a POST to the same URL) must not be redirected.
  const isLogin = rest === "/login" && request.method === "GET";

  if (!isSupabaseConfigured) {
    // Local demo without credentials: everything stays open so the UI can be
    // explored. In production a missing key is a misconfiguration, so the
    // private areas are closed instead of silently opened.
    if (isProtected && process.env.NODE_ENV === "production") {
      return new NextResponse("Service unavailable", { status: 503, headers: { "Retry-After": "300" } });
    }
    return handleI18nRouting(request);
  }

  let response = handleI18nRouting(request);

  const supabase = createServerClient(supabaseUrl!, supabasePublishableKey!, {
    cookieOptions: supabaseCookieOptions,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = handleI18nRouting(request);
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // Verifies the session token and refreshes it when needed (the refreshed
  // cookies are written to `response` above). Public pages run this too, so
  // sessions stay fresh.
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (isLogin && claims?.sub) {
    const { data: profile } = await supabase.from("profiles").select("disabled_at").eq("id", claims.sub).single();
    // A disabled account counts as signed out and stays on the login form.
    if (profile?.disabled_at) return response;
    const target = new URL(safeRedirectPath(request.nextUrl.searchParams.get("redirect")), request.url);
    const url = request.nextUrl.clone();
    url.pathname = localize(stripLocale(target.pathname).rest, locale);
    url.search = target.search;
    return withCookies(NextResponse.redirect(url), response);
  }

  if (!isProtected) return response;
  if (!claims?.sub) return redirectTo(request, "/login", locale, rest);

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, disabled_at")
    .eq("id", claims.sub)
    .single();
  if (profile?.disabled_at) return redirectTo(request, "/login", locale);

  if (isCrm) {
    if (!isStaffRole(toRole(profile?.role))) return redirectTo(request, "/portal", locale);
    // Staff pages need a session verified with the authenticator app.
    if (claims.aal !== "aal2") return redirectTo(request, "/mfa", locale, rest);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icons|images|sw.js|offline.html|offline.css|manifest.webmanifest|robots.txt|sitemap.xml|api|auth/callback|auth/confirm).*)",
  ],
};
