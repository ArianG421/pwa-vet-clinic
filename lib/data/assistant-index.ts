import { getTranslations } from "next-intl/server";
import { getServiceCategories, withDbServicePrices } from "@/lib/data/services";
import { getFaqItems } from "@/lib/data/faq";
import { clinicToday, localizeOffer, splitOffers, type OfferRow } from "@/lib/offers";
import { formatKr } from "@/lib/currency";
import { isSupabaseConfigured, supabaseUrl } from "@/lib/supabase/config";
import { createPublicClient } from "@/lib/supabase/public";
import { unstable_cache } from "next/cache";

// One shared index for both the free instant-search tier and the Ask AI
// tier's system-prompt context, so the two never drift out of sync. Every
// entry's `path` is a real, navigable route — this is also what bounds the
// AI's `navigate` tool to an enum of paths that actually exist (see
// app/api/assistant/chat/route.ts).
export type AssistantIndexEntry = {
  id: string;
  title: string;
  description: string;
  path: string;
  // Not shown to the user — boosts matching for words a visitor would
  // naturally type that don't appear in the page's own title/copy (e.g.
  // the nav calls it "Offers", but someone typing "discount" should
  // still land here).
  keywords?: string;
};

// Prices and offers come from the database and are cached in Next.js' data
// cache, which on Vercel is shared by every server instance. Staff edits
// expire it through the tag (see lib/server/actions/crm.ts and offers.ts),
// and the clinic's date is part of the key, so offers that start or end at
// midnight appear and disappear on time. The hour-long revalidation is a
// safety net if an edit is ever made outside the CRM.
export const ASSISTANT_INDEX_TAG = "assistant-index";

type IndexData = {
  services: { slug: string | null; price_from: number; price_to: number }[];
  offers: OfferRow[];
};

const getIndexData = unstable_cache(
  async (today: string): Promise<IndexData> => {
    if (!isSupabaseConfigured) return { services: [], offers: [] };
    // Shared by every visitor, so it reads as an anonymous visitor:
    // members-only offers never end up in it.
    const supabase = createPublicClient();
    const [services, offers] = await Promise.all([
      supabase.from("services").select("slug, price_from, price_to"),
      supabase.from("offers").select("*").eq("published", true).lte("starts_on", today).gte("ends_on", today),
    ]);
    // A failed read is not cached as "no data": throwing keeps the old entry.
    if (services.error || offers.error) throw new Error("assistant index: database read failed");
    return { services: services.data ?? [], offers: (offers.data ?? []) as OfferRow[] };
  },
  ["assistant-index-data-v1"],
  { tags: [ASSISTANT_INDEX_TAG], revalidate: 60 * 60 }
);

export async function getAssistantIndex(locale: string): Promise<AssistantIndexEntry[]> {
  let data: IndexData = { services: [], offers: [] };
  try {
    data = await getIndexData(clinicToday());
  } catch (error) {
    // The site and Quick links still work with the hardcoded prices.
    console.error("[assistant-index]", error instanceof Error ? error.message : "unknown error");
  }
  return computeAssistantIndex(locale, data);
}

async function computeAssistantIndex(locale: string, data: IndexData): Promise<AssistantIndexEntry[]> {
  const [tAssistant, tNav, tSite, tServicesPage, tServices, tOffers, tAbout, tFaq, tContact, tBook, tLogin] =
    await Promise.all([
      getTranslations({ locale, namespace: "assistant" }),
      getTranslations({ locale, namespace: "nav" }),
      getTranslations({ locale, namespace: "site" }),
      getTranslations({ locale, namespace: "servicesPage" }),
      getTranslations({ locale, namespace: "services" }),
      getTranslations({ locale, namespace: "offers" }),
      getTranslations({ locale, namespace: "about" }),
      getTranslations({ locale, namespace: "faq" }),
      getTranslations({ locale, namespace: "contact" }),
      getTranslations({ locale, namespace: "book" }),
      getTranslations({ locale, namespace: "login" }),
    ]);

  const dbServices = data.services;
  const dbOffers = data.offers;

  const entries: AssistantIndexEntry[] = [
    { id: "page-home", title: tAssistant("pages.home.title"), description: tSite("tagline"), path: "/", keywords: tAssistant("pages.home.keywords") },
    { id: "page-services", title: tNav("services"), description: tServicesPage("body"), path: "/services", keywords: tAssistant("pages.services.keywords") },
    { id: "page-offers", title: tNav("offers"), description: tOffers("body"), path: "/offers", keywords: tAssistant("pages.offers.keywords") },
    { id: "page-about", title: tNav("about"), description: tAbout("vision"), path: "/about", keywords: tAssistant("pages.about.keywords") },
    { id: "page-team", title: tNav("team"), description: tAbout("teamBody"), path: "/team", keywords: tAssistant("pages.team.keywords") },
    { id: "page-faq", title: tNav("faq"), description: tFaq("body"), path: "/faq", keywords: tAssistant("pages.faq.keywords") },
    { id: "page-contact", title: tNav("contact"), description: tContact("body"), path: "/contact", keywords: tAssistant("pages.contact.keywords") },
    { id: "page-book", title: tNav("bookVisit"), description: tBook("body"), path: "/book", keywords: tAssistant("pages.book.keywords") },
    { id: "page-login", title: tAssistant("pages.login.title"), description: tLogin("subtitle"), path: "/login", keywords: tAssistant("pages.login.keywords") },
  ];

  for (const category of getServiceCategories((key) => tServices(key))) {
    entries.push({
      id: `service-category-${category.slug}`,
      title: category.name,
      description: category.summary,
      path: `/services/${category.slug}`,
    });
    for (const service of withDbServicePrices(category.services, dbServices)) {
      // Prices are real facts, not marketing copy — folding them into the
      // description is what lets both Quick-links and the AI actually
      // answer "how much does X cost" instead of pointing away from it.
      const priceLabel =
        service.priceFrom === service.priceTo
          ? formatKr(service.priceFrom)
          : `${formatKr(service.priceFrom)}–${formatKr(service.priceTo)}`;
      entries.push({
        id: `service-${service.slug}`,
        title: service.name,
        description: `${service.description} (${priceLabel})`,
        path: `/services/${category.slug}`,
      });
    }
  }

  const { deal, others } = splitOffers(dbOffers);
  for (const offer of [deal, ...others].filter((o): o is OfferRow => o !== null)) {
    const text = localizeOffer(offer, locale, supabaseUrl);
    entries.push({
      id: `offer-${offer.id}`,
      title: offer.kind === "monthly_deal" ? `${tOffers("dealEyebrow")}: ${text.title}` : text.title,
      description: `${text.body} (${tOffers("validThrough", { date: text.endsOn })})`,
      path: "/offers",
    });
  }

  for (const item of getFaqItems((key) => tFaq(key))) {
    entries.push({
      id: `faq-${item.slug}`,
      title: item.question,
      description: item.answer,
      path: "/faq",
    });
  }

  return entries;
}
