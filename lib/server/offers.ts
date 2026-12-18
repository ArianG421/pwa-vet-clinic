import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { clinicToday, localizeOffer, splitOffers, type LocalizedOffer, type OfferRow } from "@/lib/offers";
import { supabaseUrl } from "@/lib/supabase/config";

// Offers that are running today, as the caller is allowed to see them. RLS
// already hides drafts, old offers and (for visitors) members-only offers;
// the date filter here also keeps staff, who may read everything, to what
// customers see.
export async function getRunningOffers(supabase: SupabaseClient): Promise<OfferRow[]> {
  const today = clinicToday();
  const { data, error } = await supabase
    .from("offers")
    .select("*, services(slug)")
    .eq("published", true)
    .lte("starts_on", today)
    .gte("ends_on", today);
  if (error) {
    console.error("[offers] read failed", error.code);
    return [];
  }
  return (data ?? []) as OfferRow[];
}

export async function getLocalizedRunningOffers(
  supabase: SupabaseClient,
  locale: string
): Promise<{ deal: LocalizedOffer | null; others: LocalizedOffer[] }> {
  const { deal, others } = splitOffers(await getRunningOffers(supabase));
  return {
    deal: deal ? localizeOffer(deal, locale, supabaseUrl) : null,
    others: others.map((o) => localizeOffer(o, locale, supabaseUrl)),
  };
}
