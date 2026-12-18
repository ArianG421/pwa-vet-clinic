import type { Metadata } from "next";
import { serviceCategoryFacts } from "@/lib/data/services";
import { routing } from "@/lib/i18n/routing";
import { site } from "@/lib/site";

// Search engine setup shared by layouts, pages, sitemap.ts and robots.ts.
//
// The site's public address: NEXT_PUBLIC_SITE_URL once the clinic's own
// domain is live, otherwise Vercel's production address, otherwise
// localhost. Canonical links, hreflang, the sitemap and Open Graph all use it.
export function siteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel.replace(/\/$/, "")}`;
  return "http://localhost:3000";
}

// Every public page, for the sitemap.
export const PUBLIC_PATHS = [
  "/",
  "/services",
  ...serviceCategoryFacts.map((c) => `/services/${c.slug}`),
  "/offers",
  "/about",
  "/team",
  "/faq",
  "/visit",
  "/shop",
  "/blog",
  "/referral",
  "/contact",
  "/book",
  "/privacy",
  "/cookies",
  "/terms",
];

// Search engines may only index the site when SITE_INDEXABLE is "true".
// Until the clinic's own domain is live, the demo on vercel.app stays out of
// search results, so a demo or test address never competes with the real
// site later.
export function isIndexable(): boolean {
  return process.env.SITE_INDEXABLE === "true";
}

// "/" + locale, matching localePrefix "as-needed": English has no prefix.
export function localizedPath(path: string, locale: string): string {
  const clean = path === "/" ? "" : path;
  return locale === routing.defaultLocale ? clean || "/" : `/${locale}${clean}`;
}

export function absoluteUrl(path: string, locale: string): string {
  const localized = localizedPath(path, locale);
  return `${siteUrl()}${localized === "/" ? "" : localized}`;
}

// Canonical URL for this language plus hreflang links to every language
// and x-default (English, the default locale).
export function languageAlternates(path: string, locale: string): Metadata["alternates"] {
  const languages: Record<string, string> = {};
  for (const l of routing.locales) languages[l === "sv" ? "sv-SE" : l] = absoluteUrl(path, l);
  languages["x-default"] = absoluteUrl(path, routing.defaultLocale);
  return { canonical: absoluteUrl(path, locale), languages };
}

// Title, description, canonical, hreflang and Open Graph for one public page.
export function pageMetadata({
  path,
  locale,
  title,
  description,
}: {
  path: string;
  locale: string;
  title?: string;
  description: string;
}): Metadata {
  const url = absoluteUrl(path, locale);
  return {
    ...(title ? { title } : {}),
    description,
    alternates: languageAlternates(path, locale),
    openGraph: {
      type: "website",
      url,
      siteName: site.name,
      locale: locale === "sv" ? "sv_SE" : "en_GB",
      ...(title ? { title: `${title} | ${site.shortName}` } : {}),
      description,
      images: [{ url: "/images/og-image.png", width: 1200, height: 630, alt: site.name }],
    },
    twitter: { card: "summary_large_image" },
  };
}

// Opening hours as facts (the translated labels live in messages/*.json
// under "site.hours"). Keep the two in step.
export const openingHours = [
  { days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "08:00", closes: "17:00" },
] as const;

// schema.org data for Google's local results: what the clinic is, where,
// when it is open and how to reach it. Only facts the site already shows.
export function clinicJsonLd(locale: string) {
  return {
    "@context": "https://schema.org",
    "@type": "VeterinaryCare",
    "@id": `${siteUrl()}/#clinic`,
    name: site.name,
    url: absoluteUrl("/", locale),
    logo: `${siteUrl()}/icons/icon-512.png`,
    image: `${siteUrl()}/images/og-image.png`,
    telephone: site.phoneHref.replace(/^tel:/, ""),
    email: site.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.line1,
      postalCode: site.address.postalCode,
      addressLocality: site.address.locality,
      addressCountry: "SE",
    },
    openingHoursSpecification: openingHours.map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: h.days.map((d) => `https://schema.org/${d}`),
      opens: h.opens,
      closes: h.closes,
    })),
    sameAs: [site.social.instagram, site.social.facebook],
  };
}
