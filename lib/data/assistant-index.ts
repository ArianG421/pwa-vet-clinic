import { getTranslations } from "next-intl/server";
import { getServiceCategories, withDbServicePrices } from "@/lib/data/services";
import { getFaqItems } from "@/lib/data/faq";
import { clinicToday, localizeOffer, splitOffers, type OfferRow } from "@/lib/offers";
import { site } from "@/lib/site";
import { formatKr } from "@/lib/currency";
import { isSupabaseConfigured, supabaseUrl } from "@/lib/supabase/config";
import { createPublicClient } from "@/lib/supabase/public";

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

// Pure derived data (translations + hardcoded facts) that only changes on
// redeploy — but it gets rebuilt on every marketing page load (from the
// layout) and every Ask AI message, so it's worth computing once per locale
// per server process rather than on every call. Caching the in-flight
// promise (not just the resolved value) means concurrent callers before the
// first computation finishes all await the same one instead of triggering
// duplicate work.
const indexCache = new Map<string, Promise<AssistantIndexEntry[]>>();

export function getAssistantIndex(locale: string): Promise<AssistantIndexEntry[]> {
  // Keyed by the clinic's date too, so offers that start or end at midnight
  // appear and disappear without waiting for an edit or a restart.
  const key = `${locale}:${clinicToday()}`;
  let cached = indexCache.get(key);
  if (!cached) {
    for (const old of indexCache.keys()) if (old.startsWith(`${locale}:`)) indexCache.delete(old);
    cached = computeAssistantIndex(locale);
    indexCache.set(key, cached);
  }
  return cached;
}

// Staff can edit prices (/crm/pricing) and offers (/crm/offers). Without
// this, an edit would show on the (uncached) pages but stay stale here until
// the server process restarts. Called by the server actions in
// lib/server/actions/crm.ts and offers.ts.
export function invalidateAssistantIndex(locale?: string) {
  if (!locale) return indexCache.clear();
  for (const key of indexCache.keys()) if (key.startsWith(`${locale}:`)) indexCache.delete(key);
}

async function computeAssistantIndex(locale: string): Promise<AssistantIndexEntry[]> {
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

  let dbServices: { slug: string | null; price_from: number; price_to: number }[] = [];
  let dbOffers: OfferRow[] = [];
  // The index is cached and shared by every visitor, so it reads as an
  // anonymous visitor: members-only offers never end up in it.
  if (isSupabaseConfigured) {
    const supabase = createPublicClient();
    const today = clinicToday();
    const [{ data: serviceRows }, { data: offerRows }] = await Promise.all([
      supabase.from("services").select("slug, price_from, price_to"),
      supabase.from("offers").select("*").eq("published", true).lte("starts_on", today).gte("ends_on", today),
    ]);
    dbServices = serviceRows ?? [];
    dbOffers = (offerRows ?? []) as OfferRow[];
  }

  const entries: AssistantIndexEntry[] = [
    { id: "page-home", title: tAssistant("pages.home.title"), description: tSite("tagline"), path: "/", keywords: tAssistant("pages.home.keywords") },
    { id: "page-services", title: tNav("services"), description: tServicesPage("body"), path: "/services", keywords: tAssistant("pages.services.keywords") },
    { id: "page-offers", title: tNav("offers"), description: tOffers("body"), path: "/offers", keywords: tAssistant("pages.offers.keywords") },
    { id: "page-about", title: tNav("about"), description: tAbout("intro", { siteName: site.name }), path: "/about", keywords: tAssistant("pages.about.keywords") },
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
