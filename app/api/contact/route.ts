import { NextResponse } from "next/server";
import { z } from "zod";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { RATE_LIMITS, checkRateLimit, getClientIp, tooManyRequests } from "@/lib/server/rate-limit";

const contactSchema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(320),
  message: z.string().trim().min(1).max(4000),
});

export async function POST(request: Request) {
  // Counted before validation, so invalid submissions use up the quota too.
  const rate = await checkRateLimit("contact", getClientIp(request.headers), RATE_LIMITS.contactPerIp);
  if (!rate.allowed) return tooManyRequests(rate);

  const body = await request.json().catch(() => null);
  const parsed = contactSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  }

  if (!isSupabaseConfigured) {
    // Demo without a backend: accept the form, but never log its contents
    // (name, email and message are personal data).
    console.log("[contact:demo-fallback] message received, not stored");
    return NextResponse.json({ ok: true });
  }

  // contact_messages no longer accepts inserts from the public API (see
  // supabase/fix-access-control.sql), so this server route is the only way
  // in. Fail closed if the server key is missing rather than fall back.
  if (!isSupabaseAdminConfigured) {
    console.error("[contact] SUPABASE_SERVICE_ROLE_KEY is not configured");
    return NextResponse.json({ error: "Could not save your message." }, { status: 503 });
  }

  const { name, email, message } = parsed.data;
  const { error } = await createAdminClient().from("contact_messages").insert({ name, email, message });

  if (error) {
    // Code only: Postgres error details can echo the submitted row.
    console.error("[contact] Supabase insert failed", error.code);
    return NextResponse.json({ error: "Could not save your message." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
