import { z } from "zod";
import { RATE_LIMITS, checkRateLimit, getClientIp } from "@/lib/server/rate-limit";

// Errors from the browser (lib/client-errors.ts), written to the server log
// so they can be found in Vercel's logs. Nothing is stored. Only a short
// message, Next.js's error digest and the path; no personal data.

const report = z.object({
  boundary: z.enum(["segment", "global"]),
  handled: z.enum(["leaving", "reloading", "show"]),
  name: z.string().max(60).optional(),
  message: z.string().max(300),
  digest: z.string().max(60).optional(),
  path: z.string().max(200),
});

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return new Response(null, { status: 403 });

  const limit = await checkRateLimit("client-error", getClientIp(request.headers), RATE_LIMITS.clientErrorPerIp);
  if (!limit.allowed) return new Response(null, { status: 204 });

  const parsed = report.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });

  // Strip anything that looks like an e-mail address before logging.
  const clean = (s?: string) => s?.replace(/[^\s@]+@[^\s@]+/g, "[e-post]");
  const r = parsed.data;
  console.error(
    "[client-error]",
    JSON.stringify({ ...r, message: clean(r.message), path: clean(r.path), ua: request.headers.get("user-agent")?.slice(0, 120) }),
  );
  return new Response(null, { status: 204 });
}
