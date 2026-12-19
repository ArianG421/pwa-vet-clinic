import "server-only";
import { createHmac } from "node:crypto";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

// Limits per route. Tuned for a single clinic: generous for real visitors,
// low enough that a script cannot spam the inbox or run up the AI bill.
export const RATE_LIMITS = {
  contactPerIp: { limit: 5, windowSeconds: 10 * 60 },
  assistantPerIp: { limit: 20, windowSeconds: 10 * 60 },
  // Stops one visitor from slowly using up the daily total.
  assistantPerIpDaily: { limit: 100, windowSeconds: 24 * 60 * 60 },
  // Overall daily cap on AI calls, whatever their source: bounds the cost.
  assistantGlobal: { limit: 1000, windowSeconds: 24 * 60 * 60 },
  emailPerStaff: { limit: 30, windowSeconds: 60 * 60 },
  // Sign-in and account e-mails, on top of Supabase Auth's own limits.
  // Per account (hashed e-mail) stops guessing one password from many IPs.
  loginPerIp: { limit: 20, windowSeconds: 10 * 60 },
  loginPerAccount: { limit: 10, windowSeconds: 10 * 60 },
  signupPerIp: { limit: 5, windowSeconds: 60 * 60 },
  resetPerIp: { limit: 5, windowSeconds: 60 * 60 },
  resetPerAccount: { limit: 3, windowSeconds: 60 * 60 },
  mfaPerUser: { limit: 10, windowSeconds: 10 * 60 },
  teamInvitePerAdmin: { limit: 20, windowSeconds: 60 * 60 },
  // Error reports from the browser (app/api/client-error): enough to see a
  // problem, not enough to flood the logs.
  clientErrorPerIp: { limit: 20, windowSeconds: 10 * 60 },
} as const;

export type RateLimitRule = { limit: number; windowSeconds: number };
export type RateLimitResult = { allowed: boolean; retryAfterSeconds: number };

// The client IP as reported by the hosting platform's proxy. Both Vercel
// and Render overwrite X-Forwarded-For with the real client address, so the
// first entry is trustworthy there; when self-hosting, make sure the
// reverse proxy does the same.
export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}

// HMAC so the stored key reveals neither the IP nor the user id. Keyed with
// the Supabase secret key, which only the server holds.
export function rateLimitKey(name: string, identifier: string, secret: string): string {
  const digest = createHmac("sha256", secret).update(identifier).digest("base64url");
  return `${name}:${digest}`;
}

export function secondsUntilWindowEnds(windowSeconds: number, nowMs = Date.now()): number {
  const nowSeconds = Math.floor(nowMs / 1000);
  return windowSeconds - (nowSeconds % windowSeconds);
}

// Without a configured backend (local demo) requests are allowed, since
// nothing is stored and no AI or e-mail cost can be incurred without keys
// either. With a backend, a database error denies the request (fail closed).
export async function checkRateLimit(name: string, identifier: string, rule: RateLimitRule): Promise<RateLimitResult> {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!isSupabaseAdminConfigured || !secret) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  const { data, error } = await createAdminClient().rpc("check_rate_limit", {
    p_key: rateLimitKey(name, identifier, secret),
    p_limit: rule.limit,
    p_window_seconds: rule.windowSeconds,
  });

  if (error) {
    console.error("[rate-limit] check failed", error.code);
    return { allowed: false, retryAfterSeconds: 60 };
  }

  return { allowed: data === true, retryAfterSeconds: secondsUntilWindowEnds(rule.windowSeconds) };
}

export function tooManyRequests(result: RateLimitResult, message = "Too many requests. Please try again later.") {
  return Response.json(
    { error: message },
    { status: 429, headers: { "Retry-After": String(result.retryAfterSeconds) } }
  );
}
