import { CalendarDays, Lock, Sparkles } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import { serviceCategoryFacts } from "@/lib/data/services";
import type { LocalizedOffer } from "@/lib/offers";

export type OfferCardLabels = {
  dealEyebrow: string;
  validThrough: string;
  membersOnly: string;
  termsLabel: string;
  bookCta: string;
  serviceLink: string;
};

function serviceHref(slug: string | null): string | null {
  if (!slug) return null;
  const category = serviceCategoryFacts.find((c) => c.services.some((s) => s.slug === slug));
  return category ? `/services/${category.slug}` : null;
}

// One offer. The deal of the month gets the large, highlighted layout.
// Text comes from staff, so it is rendered as plain text (React escapes it)
// with line breaks kept.
export function OfferCard({ offer, labels, featured = false }: { offer: LocalizedOffer; labels: OfferCardLabels; featured?: boolean }) {
  const href = serviceHref(offer.serviceSlug);
  return (
    <article
      className={`flex flex-col overflow-hidden rounded-3xl border shadow-sm ${
        featured ? "border-brand-600 bg-brand-800 text-white md:flex-row" : "border-black/5 bg-surface text-ink"
      }`}
    >
      {offer.imageUrl && (
        // Public image from Supabase Storage, uploaded by staff and checked
        // on the server. Not served through next/image, whose remote hosts
        // would have to be fixed at build time.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={offer.imageUrl}
          alt=""
          loading="lazy"
          className={featured ? "h-56 w-full object-cover md:h-auto md:w-2/5" : "h-44 w-full object-cover"}
        />
      )}
      <div className={`flex flex-1 flex-col ${featured ? "p-6 sm:p-8" : "p-6"}`}>
        <div className="flex flex-wrap items-center gap-2">
          {featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-accent-500 px-3 py-1 text-xs font-semibold text-white">
              <Sparkles className="h-3.5 w-3.5" /> {labels.dealEyebrow}
            </span>
          )}
          {offer.badge && (
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                featured ? "bg-white text-brand-800" : "bg-accent-50 text-accent-700"
              }`}
            >
              {offer.badge}
            </span>
          )}
          {offer.membersOnly && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                featured ? "bg-white/10 text-brand-100" : "bg-brand-50 text-brand-800"
              }`}
            >
              <Lock className="h-3 w-3" /> {labels.membersOnly}
            </span>
          )}
        </div>
        <h3 className={`mt-3 font-semibold ${featured ? "text-2xl sm:text-3xl" : "text-lg"}`}>{offer.title}</h3>
        {offer.body && (
          <p className={`mt-2 whitespace-pre-line text-sm ${featured ? "text-brand-100 sm:text-base" : "text-ink-muted"}`}>
            {offer.body}
          </p>
        )}
        <p className={`mt-4 inline-flex items-center gap-1.5 text-xs font-medium ${featured ? "text-brand-100" : "text-ink-muted"}`}>
          <CalendarDays className="h-3.5 w-3.5" /> {labels.validThrough}
        </p>
        {offer.terms && (
          <p className={`mt-2 whitespace-pre-line text-xs ${featured ? "text-brand-100/80" : "text-ink-muted"}`}>
            <span className="font-semibold">{labels.termsLabel}:</span> {offer.terms}
          </p>
        )}
        <div className="mt-auto flex flex-wrap gap-3 pt-6">
          <Link
            href="/book"
            className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-colors ${
              featured ? "bg-accent-500 text-white hover:bg-accent-600" : "bg-brand-700 text-white hover:bg-brand-800"
            }`}
          >
            {labels.bookCta}
          </Link>
          {href && (
            <Link
              href={href}
              className={`rounded-full border px-5 py-2.5 text-sm font-semibold transition-colors ${
                featured ? "border-white/30 text-white hover:bg-white/10" : "border-black/10 text-ink hover:bg-surface-muted"
              }`}
            >
              {labels.serviceLink}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
