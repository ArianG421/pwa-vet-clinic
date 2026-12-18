import { getTranslations } from "next-intl/server";
import { Lock, Tag } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import { OfferCard, type OfferCardLabels } from "@/components/offers/offer-card";
import type { LocalizedOffer } from "@/lib/offers";

function formatDay(isoDate: string, locale: string) {
  return new Intl.DateTimeFormat(locale === "sv" ? "sv-SE" : "en-GB", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

// The deal of the month and the other running offers, shared by the public
// offers page and the customer portal.
export async function OffersSection({
  deal,
  others,
  locale,
  signedIn,
}: {
  deal: LocalizedOffer | null;
  others: LocalizedOffer[];
  locale: string;
  signedIn: boolean;
}) {
  const t = await getTranslations({ locale, namespace: "offers" });
  const labelsFor = (offer: LocalizedOffer): OfferCardLabels => ({
    dealEyebrow: t("dealEyebrow"),
    validThrough: t("validThrough", { date: formatDay(offer.endsOn, locale) }),
    membersOnly: t("membersOnly"),
    termsLabel: t("termsLabel"),
    bookCta: t("bookCta"),
    serviceLink: t("serviceLink"),
  });

  return (
    <div className="space-y-10">
      {deal ? (
        <OfferCard offer={deal} labels={labelsFor(deal)} featured />
      ) : (
        others.length === 0 && (
          <div className="rounded-3xl border border-dashed border-black/10 bg-surface p-10 text-center">
            <Tag className="mx-auto h-8 w-8 text-brand-600" />
            <p className="mt-3 font-semibold text-ink">{t("emptyTitle")}</p>
            <p className="mt-1 text-sm text-ink-muted">{t("emptyBody")}</p>
          </div>
        )
      )}

      {others.length > 0 && (
        <section>
          {deal && <h2 className="text-lg font-semibold text-ink">{t("otherHeading")}</h2>}
          <div className={`grid gap-6 md:grid-cols-2 ${deal ? "mt-4" : ""}`}>
            {others.map((offer) => (
              <OfferCard key={offer.id} offer={offer} labels={labelsFor(offer)} />
            ))}
          </div>
        </section>
      )}

      {!signedIn && (
        <div className="flex flex-col items-start gap-4 rounded-3xl bg-brand-50 p-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
            <div>
              <p className="font-semibold text-ink">{t("membersTeaserTitle")}</p>
              <p className="mt-1 text-sm text-ink-muted">{t("membersTeaserBody")}</p>
            </div>
          </div>
          <Link
            href="/login"
            className="shrink-0 rounded-full bg-brand-700 font-heading px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-800"
          >
            {t("membersTeaserCta")}
          </Link>
        </div>
      )}
    </div>
  );
}
