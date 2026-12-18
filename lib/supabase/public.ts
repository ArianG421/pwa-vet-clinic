import "server-only";
import { createClient } from "@supabase/supabase-js";

// A server-side client with no session: it always reads as an anonymous
// visitor. Use it for data that is cached and shared between visitors (such
// as the assistant index), so a signed-in user's view can never be cached
// and shown to someone else.
export function createPublicClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
