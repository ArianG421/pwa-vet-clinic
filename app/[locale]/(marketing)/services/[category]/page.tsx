import { notFound } from "next/navigation";
import { Link } from "@/lib/i18n/navigation";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Clock } from "lucide-react";
import { getServiceCategory, getServiceRichContent, serviceCategoryFacts, withDbServicePrices } from "@/lib/data/services";
import { formatKr } from "@/lib/currency";
import Image from "next/image";
import { PageBanner } from "@/components/site/page-banner";
import { Eyebrow } from "@/components/site/paw-icon";
import { categoryImages, emergencyIllustrations } from "@/lib/site-images";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { ServiceRichContentBlock } from "@/components/service-rich-content";
import { StickyPricingCta } from "@/components/sticky-pricing-cta";
import { routing } from "@/lib/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    serviceCategoryFacts.map((c) => ({ locale, category: c.slug }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; locale: string }>;
}): Promise<Metadata> {
  const { category, locale } = await params;
  const tServices = await getTranslations({ locale, namespace: "services" });
  const cat = getServiceCategory((key) => tServices(key), category);
  if (!cat) return {};
  const tSeo = await getTranslations({ locale, namespace: "seo" });
  return pageMetadata({
    path: `/services/${category}`,
    locale,
    title: tSeo("category", { name: cat.name }),
    description: cat.description,
  });
}

export default async function ServiceCategoryPage({
  params,
}: {
  params: Promise<{ category: string; locale: string }>;
}) {
  const { category, locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("serviceCategory");
  const tServices = await getTranslations("services");
  const cat = getServiceCategory((key) => tServices(key), category);
  if (!cat) notFound();
  const richContent = getServiceRichContent((key) => tServices.raw(key), category);

  let services = cat.services;
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("services")
      .select("slug, price_from, price_to, service_categories!inner(slug)")
      .eq("service_categories.slug", category);
    if (data) services = withDbServicePrices(cat.services, data as { slug: string | null; price_from: number; price_to: number }[]);
  }

  function formatPrice(from: number, to: number) {
    if (from === 0 && to === 0) return t("priceIncluded");
    if (from === to) return formatKr(from);
    return `${formatKr(from)}–${formatKr(to)}`;
  }

  function formatDuration(minutes: number) {
    if (minutes >= 60) {
      const hours = Math.round((minutes / 60) * 10) / 10;
      return t("durationHr", { hours });
    }
    return t("durationMin", { minutes });
  }

  const images = categoryImages[category];
  const photos = images?.photos ?? [];

  return (
    <>
      <PageBanner name={images?.banner ?? "field"} />

      <div className="site-container grid gap-12 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 lg:py-20">
        <div>
          <Breadcrumbs items={[{ label: t("servicesCrumb"), href: "/services" }, { label: cat.name }]} />
          <h1 className="heading-xl mt-5">{cat.name}</h1>
          <p className="mt-5 leading-relaxed text-ink-muted">{richContent?.intro ?? cat.description}</p>
          {richContent && (
            <div className="mt-2">
              <ServiceRichContentBlock content={richContent} showIntro={false} />
            </div>
          )}
          <p className="mt-8 text-ink-muted">
            {t.rich("contactMore", {
              contact: (chunks) => (
                <Link href="/contact" className="font-semibold text-ink underline-offset-2 hover:underline">
                  {chunks}
                </Link>
              ),
            })}
          </p>
        </div>

        {photos.length > 0 && (
          <div className="space-y-6 lg:sticky lg:top-8 lg:self-start">
            {photos.map((photo, i) => (
              <Image
                key={photo.src}
                src={photo.src}
                alt={i === 0 ? t("photoAlt", { category: cat.name }) : ""}
                width={photo.width}
                height={photo.height}
                sizes="(min-width: 1024px) 560px, 100vw"
                className="photo h-auto w-full object-cover"
                priority={i === 0}
              />
            ))}
          </div>
        )}
      </div>

      {category === "emergency" && (
        <div className="site-container -mt-4 pb-14">
          <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {emergencyIllustrations.map((ill) => (
              <li key={ill.src}>
                <Image src={ill.src} alt="" width={ill.width} height={ill.height} sizes="(min-width: 1024px) 280px, 50vw" className="h-auto w-full" />
              </li>
            ))}
          </ul>
        </div>
      )}

      <section id="pricing" aria-labelledby="pricing-heading" className="bg-pattern scroll-mt-8">
        <div className="site-container py-16 lg:py-20">
          <div className="mx-auto max-w-3xl">
            <Eyebrow>{cat.name}</Eyebrow>
            <h2 id="pricing-heading" className="heading-lg mt-3">{t("pricingHeading")}</h2>
            <ul className="mt-8 space-y-6 rounded-3xl bg-white p-6 shadow-[0_20px_50px_-30px_rgba(45,46,51,0.35)] sm:p-10">
              {services.map((service) => (
                <li key={service.slug}>
                  {/* On phones the price goes under the name: side by side, a
                      long name pushed a price like "18 000 kr–32 000 kr" off
                      the card. */}
                  <div className="flex flex-col sm:flex-row sm:items-baseline sm:gap-3">
                    <h3 className="font-heading text-lg font-bold text-ink">{service.name}</h3>
                    <span className="hidden min-w-6 flex-1 translate-y-[-4px] border-b-2 border-dotted border-black/15 sm:block" aria-hidden />
                    <p className="mt-0.5 font-bold uppercase tracking-wide text-accent-500 sm:mt-0 sm:shrink-0 sm:whitespace-nowrap sm:text-right">
                      {formatPrice(service.priceFrom, service.priceTo)}
                    </p>
                  </div>
                  <p className="mt-1 text-[0.9375rem] text-ink-muted">{service.description}</p>
                  <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-ink-muted">
                    <Clock className="h-3.5 w-3.5" aria-hidden /> {formatDuration(service.durationMinutes)}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-ink-muted">{t("pricingDisclaimer")}</p>

            <div className="mt-10 flex flex-col items-start gap-5 rounded-3xl bg-night p-8 text-white sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-heading text-xl font-bold">{t("readyToBook", { category: cat.name.toLowerCase() })}</p>
                <p className="mt-1 text-white/75">{t("priorityNote")}</p>
              </div>
              <Link href="/book" className="btn btn-primary shrink-0">
                {t("bookAppointment")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {richContent && <StickyPricingCta targetId="pricing" label={t("jumpToPricing")} />}
    </>
  );
}
