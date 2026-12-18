"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { AUTH_FEATURES, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/auth/features";
import { isStaffRole, toRole } from "@/lib/auth/roles";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { RATE_LIMITS, checkRateLimit, getClientIp } from "@/lib/server/rate-limit";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

// Sign-in, sign-up, password reset and MFA. Everything runs on the server:
// the session cookies are set here, input is validated with zod, and each
// endpoint is rate limited on top of Supabase Auth's own limits.
//
// Results carry an error *code*, translated in the browser, never a raw
// Supabase message. Messages that would reveal whether an e-mail address
// has an account (sign-up, reset) always report success.

export type AuthErrorCode =
  | "not_configured"
  | "invalid_input"
  | "invalid_credentials"
  | "email_not_confirmed"
  | "weak_password"
  | "same_password"
  | "rate_limited"
  | "invalid_code"
  | "mfa_required"
  | "signed_out"
  | "feature_disabled"
  | "unknown";

export type AuthResult<T = null> = { ok: true; data: T } | { ok: false; code: AuthErrorCode };

const email = z.string().trim().toLowerCase().email().max(254);
const password = z.string().min(PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH);
const totpCode = z.string().trim().regex(/^\d{6}$/);

function fail(code: AuthErrorCode): { ok: false; code: AuthErrorCode } {
  return { ok: false, code };
}

async function requestContext() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  // Server Actions only run when Origin matches the host (Next.js CSRF
  // check), so this is the site the visitor is on.
  const origin = h.get("origin") ?? `${proto}://${host}`;
  return { origin, ip: getClientIp(h) };
}

// Links in auth e-mails go to /auth/confirm, which verifies the token on
// the server. Works in any browser or app, unlike a PKCE code that only the
// browser that asked for it can redeem. Requires the e-mail templates
// described in supabase/auth-email-templates.md.
function confirmUrl(origin: string, next: string) {
  return `${origin}/auth/confirm?next=${encodeURIComponent(next)}`;
}

async function allowed(name: string, identifier: string, rule: { limit: number; windowSeconds: number }) {
  return (await checkRateLimit(name, identifier, rule)).allowed;
}

function mapSupabaseError(error: { code?: string; status?: number } | null): AuthErrorCode {
  switch (error?.code) {
    case "invalid_credentials":
      return "invalid_credentials";
    case "email_not_confirmed":
      return "email_not_confirmed";
    case "weak_password":
      return "weak_password";
    case "same_password":
      return "same_password";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "rate_limited";
    case "insufficient_aal":
      return "mfa_required";
    case "mfa_verification_failed":
    case "mfa_challenge_expired":
    case "otp_expired":
      return "invalid_code";
    default:
      return error?.status === 429 ? "rate_limited" : "unknown";
  }
}

// Where to send someone right after a successful first factor: staff and
// admins must pass MFA first, customers go where they were heading.
async function nextAfterSignIn(supabase: Awaited<ReturnType<typeof createClient>>, userId: string, redirect: string) {
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", userId).single();
  if (isStaffRole(toRole(profile?.role))) {
    return `/mfa?redirect=${encodeURIComponent(redirect)}`;
  }
  return redirect;
}

// --- Password sign-in ---------------------------------------------------------

export async function signInWithPassword(input: {
  email: string;
  password: string;
  redirect?: string;
}): Promise<AuthResult<{ next: string }>> {
  if (!isSupabaseConfigured) return fail("not_configured");
  const parsed = z
    .object({ email, password: z.string().min(1).max(PASSWORD_MAX_LENGTH), redirect: z.string().optional() })
    .safeParse(input);
  if (!parsed.success) return fail("invalid_input");

  const { ip } = await requestContext();
  if (!(await allowed("login-ip", ip, RATE_LIMITS.loginPerIp))) return fail("rate_limited");
  if (!(await allowed("login-account", parsed.data.email, RATE_LIMITS.loginPerAccount))) return fail("rate_limited");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error || !data.user) return fail(mapSupabaseError(error));

  const redirect = safeRedirectPath(parsed.data.redirect);
  return { ok: true, data: { next: await nextAfterSignIn(supabase, data.user.id, redirect) } };
}

// --- Sign-up -------------------------------------------------------------------

export async function signUp(input: { email: string; password: string; fullName: string }): Promise<AuthResult> {
  if (!isSupabaseConfigured) return fail("not_configured");
  const parsed = z
    .object({ email, password, fullName: z.string().trim().min(1).max(200) })
    .safeParse(input);
  if (!parsed.success) {
    const passwordIssue = parsed.error.issues.some((issue) => issue.path[0] === "password");
    return fail(passwordIssue ? "weak_password" : "invalid_input");
  }

  const { origin, ip } = await requestContext();
  if (!(await allowed("signup-ip", ip, RATE_LIMITS.signupPerIp))) return fail("rate_limited");

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      // The profile trigger copies full_name. Role always starts as
      // 'client'; only an admin can change it.
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: confirmUrl(origin, "/portal"),
    },
  });

  // An already registered address gets the same answer, so the form can't
  // be used to find out who is a customer.
  if (error) {
    const code = mapSupabaseError(error);
    if (code === "weak_password" || code === "rate_limited") return fail(code);
    if (error.code !== "user_already_exists") console.error("[auth:signUp] failed", error.code ?? error.status);
  }
  return { ok: true, data: null };
}

// --- Password reset ------------------------------------------------------------

export async function requestPasswordReset(input: { email: string }): Promise<AuthResult> {
  if (!isSupabaseConfigured) return fail("not_configured");
  const parsed = z.object({ email }).safeParse(input);
  if (!parsed.success) return fail("invalid_input");

  const { origin, ip } = await requestContext();
  if (!(await allowed("reset-ip", ip, RATE_LIMITS.resetPerIp))) return fail("rate_limited");
  // Silently drop extra requests for one address: still "success", so the
  // answer never depends on whether the address exists.
  if (!(await allowed("reset-account", parsed.data.email, RATE_LIMITS.resetPerAccount))) {
    return { ok: true, data: null };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: confirmUrl(origin, "/reset-password"),
  });
  if (error && mapSupabaseError(error) !== "rate_limited") {
    console.error("[auth:reset] failed", error.code ?? error.status);
  }
  return { ok: true, data: null };
}

// Sets a new password for the signed-in user: after following a reset link,
// or from the account page. Supabase requires an MFA-verified session for
// accounts that have MFA, reported as mfa_required.
export async function updatePassword(input: { password: string }): Promise<AuthResult> {
  if (!isSupabaseConfigured) return fail("not_configured");
  const parsed = z.object({ password }).safeParse(input);
  if (!parsed.success) return fail("weak_password");

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return fail("signed_out");

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return fail(mapSupabaseError(error));
  return { ok: true, data: null };
}

// --- Links with tokens in the URL fragment (/auth/complete) ---------------

// Finishes a sign-in from an e-mail link whose tokens arrive in the URL
// fragment (Supabase's default invitation e-mail). The tokens are checked
// with Supabase Auth before the session cookie is set.
export async function completeSessionFromLink(input: {
  accessToken: string;
  refreshToken: string;
}): Promise<AuthResult> {
  if (!isSupabaseConfigured) return fail("not_configured");
  const parsed = z
    .object({ accessToken: z.string().min(20).max(4096), refreshToken: z.string().min(6).max(512) })
    .safeParse(input);
  if (!parsed.success) return fail("invalid_input");

  const supabase = await createClient();
  const { error } = await supabase.auth.setSession({
    access_token: parsed.data.accessToken,
    refresh_token: parsed.data.refreshToken,
  });
  if (error) return fail("signed_out");
  const { data } = await supabase.auth.getUser();
  if (!data.user) return fail("signed_out");
  return { ok: true, data: null };
}

// --- Sign-out --------------------------------------------------------------------

export async function signOut(): Promise<AuthResult> {
  if (!isSupabaseConfigured) return { ok: true, data: null };
  const supabase = await createClient();
  await supabase.auth.signOut();
  return { ok: true, data: null };
}

// --- E-mail code (built, switched off: AUTH_FEATURES.emailCode) -----------------

export async function sendLoginCode(input: { email: string; redirect?: string }): Promise<AuthResult> {
  if (!AUTH_FEATURES.emailCode) return fail("feature_disabled");
  if (!isSupabaseConfigured) return fail("not_configured");
  const parsed = z.object({ email, redirect: z.string().optional() }).safeParse(input);
  if (!parsed.success) return fail("invalid_input");

  const { origin, ip } = await requestContext();
  if (!(await allowed("login-ip", ip, RATE_LIMITS.loginPerIp))) return fail("rate_limited");
  if (!(await allowed("login-account", parsed.data.email, RATE_LIMITS.loginPerAccount))) return fail("rate_limited");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    // Codes never create accounts; registering needs a password.
    options: { shouldCreateUser: false, emailRedirectTo: confirmUrl(origin, safeRedirectPath(parsed.data.redirect)) },
  });
  if (error && mapSupabaseError(error) === "rate_limited") return fail("rate_limited");
  return { ok: true, data: null };
}

export async function verifyLoginCode(input: {
  email: string;
  code: string;
  redirect?: string;
}): Promise<AuthResult<{ next: string }>> {
  if (!AUTH_FEATURES.emailCode) return fail("feature_disabled");
  if (!isSupabaseConfigured) return fail("not_configured");
  const parsed = z.object({ email, code: totpCode, redirect: z.string().optional() }).safeParse(input);
  if (!parsed.success) return fail("invalid_code");

  if (!(await allowed("login-account", parsed.data.email, RATE_LIMITS.loginPerAccount))) return fail("rate_limited");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    email: parsed.data.email,
    token: parsed.data.code,
    type: "email",
  });
  if (error || !data.user) return fail(error ? "invalid_code" : "unknown");

  const redirect = safeRedirectPath(parsed.data.redirect);
  return { ok: true, data: { next: await nextAfterSignIn(supabase, data.user.id, redirect) } };
}

// --- MFA (TOTP authenticator app) -----------------------------------------------

export type MfaState = {
  hasVerifiedFactor: boolean;
  currentLevel: "aal1" | "aal2";
};

export async function getMfaState(): Promise<AuthResult<MfaState>> {
  if (!isSupabaseConfigured) return fail("not_configured");
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return fail("signed_out");

  const { data: factors, error } = await supabase.auth.mfa.listFactors();
  if (error) return fail("unknown");
  return {
    ok: true,
    data: {
      hasVerifiedFactor: factors.totp.length > 0,
      currentLevel: claims.claims.aal === "aal2" ? "aal2" : "aal1",
    },
  };
}

// Starts adding an authenticator app. Any half-finished (unverified) setup
// is removed first, so retrying never piles up factors.
export async function startTotpEnrollment(): Promise<
  AuthResult<{ factorId: string; qrCode: string; secret: string }>
> {
  if (!isSupabaseConfigured) return fail("not_configured");
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return fail("signed_out");
  if (!(await allowed("mfa", userId, RATE_LIMITS.mfaPerUser))) return fail("rate_limited");

  const { data: factors } = await supabase.auth.mfa.listFactors();
  if (factors && factors.totp.length > 0) return fail("invalid_input"); // Already set up: verify instead.
  for (const factor of factors?.all ?? []) {
    if (factor.factor_type === "totp" && factor.status === "unverified") {
      await supabase.auth.mfa.unenroll({ factorId: factor.id });
    }
  }

  const { data, error } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: `Authenticator ${new Date().toISOString().slice(0, 10)}`,
  });
  if (error || !data) return fail(mapSupabaseError(error));
  return { ok: true, data: { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret } };
}

// Verifies a 6-digit code: completes a new setup (factorId given) or
// upgrades the session to aal2 with the existing factor.
export async function verifyTotp(input: {
  code: string;
  factorId?: string;
  redirect?: string;
}): Promise<AuthResult<{ next: string }>> {
  if (!isSupabaseConfigured) return fail("not_configured");
  const parsed = z
    .object({ code: totpCode, factorId: z.string().uuid().optional(), redirect: z.string().optional() })
    .safeParse(input);
  if (!parsed.success) return fail("invalid_code");

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return fail("signed_out");
  if (!(await allowed("mfa", userId, RATE_LIMITS.mfaPerUser))) return fail("rate_limited");

  let factorId = parsed.data.factorId;
  if (!factorId) {
    const { data: factors } = await supabase.auth.mfa.listFactors();
    factorId = factors?.totp[0]?.id;
  }
  if (!factorId) return fail("invalid_input");

  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: parsed.data.code });
  if (error) return fail(mapSupabaseError(error) === "rate_limited" ? "rate_limited" : "invalid_code");

  return { ok: true, data: { next: safeRedirectPath(parsed.data.redirect, "/crm") } };
}
