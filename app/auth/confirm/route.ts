import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";

// Target of the links in Supabase Auth e-mails (sign-up confirmation,
// password reset, staff invitation, sign-in link). Three link formats:
//   1. ?token_hash=…&type=… (our own templates, see
//      supabase/auth-email-templates.md): verified here on the server; works
//      in any browser or app. Needs a custom SMTP provider on Supabase's free
//      plan, so it is ready but not active yet.
//   2. ?code=… (Supabase's default template, PKCE): exchanged here; works in
//      the browser that asked for the e-mail.
//   3. #access_token=… (default template for invitations): the fragment
//      never reaches the server, so /auth/complete finishes it in the
//      browser. Browsers keep the fragment across this redirect.
const ALLOWED_TYPES: EmailOtpType[] = ["signup", "invite", "recovery", "magiclink", "email", "email_change"];

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeRedirectPath(searchParams.get("next"), "/portal", origin);

  const code = searchParams.get("code");

  if (tokenHash && type && ALLOWED_TYPES.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      // Invited staff and password resets must choose a password first.
      const destination = type === "invite" || type === "recovery" ? "/reset-password" : next;
      return NextResponse.redirect(new URL(destination, origin));
    }
    return NextResponse.redirect(new URL("/login?error=link", origin));
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return NextResponse.redirect(new URL(error ? "/login?error=link" : next, origin));
  }

  if (searchParams.get("error")) {
    return NextResponse.redirect(new URL("/login?error=link", origin));
  }

  const complete = new URL("/auth/complete", origin);
  complete.searchParams.set("next", next);
  return NextResponse.redirect(complete);
}
