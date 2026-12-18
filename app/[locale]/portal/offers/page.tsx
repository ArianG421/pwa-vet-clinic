import { getTranslations, setRequestLocale } from "next-intl/server";
import { OffersSection } from "@/components/offers/offers-section";
import { getAuthContext } from "@/lib/server/auth";
import { getLocalizedRunningOffers } from "@/lib/server/offers";
import { isSupabaseConfigured } from "@/lib/supabase/config";

// The proxy has already required sign-in; members-only offers show because
// the query runs with the customer's own session.
export default async function PortalOffersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("portal.offers");

  const auth = isSupabaseConfigured ? await getAuthContext() : null;
  const offers = auth ? await getLocalizedRunningOffers(auth.supabase, locale) : { deal: null, others: [] };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">{t("eyebrow")}</p>
      <h1 className="mt-1 text-2xl font-semibold text-ink sm:text-3xl">{t("title")}</h1>
      <p className="mt-2 max-w-xl text-sm text-ink-muted">{t("subtitle")}</p>
      <div className="mt-8">
        <OffersSection deal={offers.deal} others={offers.others} locale={locale} signedIn={Boolean(auth)} />
      </div>
    </div>
  );
}
