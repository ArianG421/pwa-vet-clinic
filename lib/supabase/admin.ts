import "server-only";
import { createClient } from "@supabase/supabase-js";

// Admin client using the project's secret key (sb_secret_…, which replaces
// the legacy service_role JWT). It bypasses RLS, so it may only run in server
// code (the import above turns any client-side import into a build error)
// and only after the calling route has validated input and checked who is
// asking. Never prefix this variable with NEXT_PUBLIC_.
const secretKey = process.env.SUPABASE_SECRET_KEY;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;

export const isSupabaseAdminConfigured = Boolean(url && secretKey);

export function createAdminClient() {
  if (!url || !secretKey) {
    throw new Error("SUPABASE_SECRET_KEY is not configured.");
  }
  return createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
