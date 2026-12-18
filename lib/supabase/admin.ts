import "server-only";
import { createClient } from "@supabase/supabase-js";

// Service-role client: bypasses RLS, so it may only run in server code
// (the import above turns any client-side import into a build error) and
// only after the calling route has validated input and checked who is
// asking. Never prefix this variable with NEXT_PUBLIC_.
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;

export const isSupabaseAdminConfigured = Boolean(url && serviceRoleKey);

export function createAdminClient() {
  if (!url || !serviceRoleKey) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured.");
  }
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
