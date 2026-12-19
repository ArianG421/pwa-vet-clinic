import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getMfaState,
  signInWithPassword,
  startTotpEnrollment,
  verifyLoginCode,
  verifyTotp,
} from "@/lib/server/actions/auth";

// The sign-in steps, as a plain JSON endpoint instead of Server Actions.
//
// A Server Action that sets the session cookie makes Next.js re-render the
// current page and refetch its prefetched links in the background, just as
// the browser starts leaving the page for the next one. When one of those
// requests is cut off (a phone network, a tab opened before a deploy whose
// action ids no longer exist), Next.js shows its "This page couldn't load"
// screen. A plain fetch() has no such side effects: the cookie is set on
// this response and the form then does a full page load.
//
// Same validation, rate limits and results as before: the handler calls
// the existing functions in lib/server/actions/auth.ts.

const body = z.discriminatedUnion("op", [
  z.object({ op: z.literal("signIn"), input: z.object({ email: z.string(), password: z.string(), redirect: z.string().optional() }) }),
  z.object({ op: z.literal("verifyCode"), input: z.object({ email: z.string(), code: z.string(), redirect: z.string().optional() }) }),
  z.object({ op: z.literal("mfaState") }),
  z.object({ op: z.literal("startEnrollment") }),
  z.object({ op: z.literal("verifyTotp"), input: z.object({ code: z.string(), factorId: z.string().optional(), redirect: z.string().optional() }) }),
]);

// CSRF: Server Actions check that Origin matches the host; this endpoint
// does the same, and only accepts JSON (a cross-site form can't send it
// without a CORS preflight, which we never answer).
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request) || !request.headers.get("content-type")?.startsWith("application/json")) {
    return NextResponse.json({ ok: false, code: "invalid_input" }, { status: 403 });
  }
  const parsed = body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, code: "invalid_input" }, { status: 400 });

  const call = parsed.data;
  const result =
    call.op === "signIn"
      ? await signInWithPassword(call.input)
      : call.op === "verifyCode"
        ? await verifyLoginCode(call.input)
        : call.op === "mfaState"
          ? await getMfaState()
          : call.op === "startEnrollment"
            ? await startTotpEnrollment()
            : await verifyTotp(call.input);

  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
