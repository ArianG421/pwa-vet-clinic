import { unstable_cache } from "next/cache";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createPublicClient } from "@/lib/supabase/public";

// The service pages show the prices staff set in the CRM. They are read
// once and kept in Next.js' data cache (shared by every server instance on
// Vercel), so the pages can be served statically instead of querying the
// database on every visit. A price change in the CRM expires the tag at
// once (lib/server/actions/crm.ts); the hour-long revalidation is a safety
// net for edits made outside the CRM.
export const SERVICE_PRICES_TAG = "service-prices";
export const SERVICE_PRICES_REVALIDATE_SECONDS = 60 * 60;

export type DbServicePrice = { slug: string | null; price_from: number; price_to: number };

const readServicePrices = unstable_cache(
  async (): Promise<DbServicePrice[]> => {
    // Prices are public: read them as an anonymous visitor, without the
    // visitor's cookies, so the result is the same for everyone.
    const { data, error } = await createPublicClient().from("services").select("slug, price_from, price_to");
    // A failed read is not cached as "no prices": throwing keeps the old entry.
    if (error) throw new Error("service prices: database read failed");
    return data ?? [];
  },
  ["service-prices-v1"],
  { tags: [SERVICE_PRICES_TAG], revalidate: SERVICE_PRICES_REVALIDATE_SECONDS }
);

// The live prices, or an empty list when the database is not configured or
// cannot be read; callers then keep the hardcoded prices.
export async function getServicePrices(): Promise<DbServicePrice[]> {
  if (!isSupabaseConfigured) return [];
  try {
    return await readServicePrices();
  } catch (error) {
    console.error("[service-prices]", error instanceof Error ? error.message : "unknown error");
    return [];
  }
}
