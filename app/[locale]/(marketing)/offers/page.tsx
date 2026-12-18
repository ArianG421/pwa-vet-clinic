import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OffersSection } from "@/components/offers/offers-section";
import { getLocalizedRunningOffers } from "@/lib/server/offers";
import { pageMetadata } from "@/lib/seo";
import { PageBanner } from "@/components/site/page-banner";
import { Eyebrow } from "@/components/site/paw-icon";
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
    <>
      <PageBanner name="bridge" />
      <div className="site-container py-14 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow className="justify-center">{t("eyebrow")}</Eyebrow>
          <h1 className="heading-xl mt-4">{t("title")}</h1>
          <p className="mt-5 leading-relaxed text-ink-muted">{t("body")}</p>
        </div>
        <div className="mx-auto mt-12 max-w-5xl">
          <OffersSection deal={offers.deal} others={offers.others} locale={locale} signedIn={signedIn} />
        </div>
      </div>
    </>
  );
}
