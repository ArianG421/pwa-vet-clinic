import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { createClient } from "@/lib/supabase/server";

// Target of the links in Supabase Auth e-mails (sign-up confirmation,
// password reset, staff invitation, sign-in link). The token hash is
// verified here on the server, which sets the session cookie, so the link
// works in whatever browser or app opens it. The e-mail templates that
// produce these links are in supabase/auth-email-templates.md.
const ALLOWED_TYPES: EmailOtpType[] = ["signup", "invite", "recovery", "magiclink", "email", "email_change"];

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const next = safeRedirectPath(searchParams.get("next"), "/portal", origin);

  if (tokenHash && type && ALLOWED_TYPES.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) {
      // Invited staff and password resets must choose a password first.
      const destination = type === "invite" || type === "recovery" ? "/reset-password" : next;
      return NextResponse.redirect(new URL(destination, origin));
    }
  }

  return NextResponse.redirect(new URL("/login?error=link", origin));
}
