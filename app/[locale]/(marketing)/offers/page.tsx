import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OffersSection } from "@/components/offers/offers-section";
import { getLocalizedRunningOffers } from "@/lib/server/offers";
import { pageMetadata } from "@/lib/seo";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "offers" });
  const tSeo = await getTranslations({ locale, namespace: "seo" });
  return pageMetadata({ path: "/offers", locale, title: tSeo("offers"), description: t("body") });
}

// Rendered per request: offers change without a deploy, and signed-in
// customers also see members-only offers (RLS decides, with their session).
export default async function OffersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("offers");

  let offers: Awaited<ReturnType<typeof getLocalizedRunningOffers>> = { deal: null, others: [] };
  let signedIn = false;
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const [{ data: claims }, running] = await Promise.all([
      supabase.auth.getClaims(),
      getLocalizedRunningOffers(supabase, locale),
    ]);
    signedIn = Boolean(claims?.claims?.sub);
    offers = running;
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">{t("eyebrow")}</p>
        <h1 className="mt-2 text-3xl font-semibold text-ink sm:text-4xl">{t("title")}</h1>
        <p className="mt-4 text-ink-muted">{t("body")}</p>
      </div>
      <div className="mt-12">
        <OffersSection deal={offers.deal} others={offers.others} locale={locale} signedIn={signedIn} />
      </div>
    </div>
  );
}
