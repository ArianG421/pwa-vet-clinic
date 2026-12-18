import Image from "next/image";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { BadgeCheck, CalendarX, Clock, CreditCard, ShieldPlus, Thermometer } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import { PageBanner } from "@/components/site/page-banner";
import { Eyebrow } from "@/components/site/paw-icon";
import { visitImages, type SiteImage } from "@/lib/site-images";
import { routing } from "@/lib/i18n/routing";
import { pageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "visit" });
  const tSeo = await getTranslations({ locale, namespace: "seo" });
  return pageMetadata({ path: "/visit", locale, title: tSeo("visit"), description: t("intro") });
}

// Icons for the six facts, in the order of visit.facts in messages/*.json.
const FACT_ICONS = [ShieldPlus, BadgeCheck, Thermometer, Clock, CreditCard, CalendarX];

type Section = { key: "vaccination" | "surgery" | "xray"; image: SiteImage };
const SECTIONS: Section[] = [
  { key: "vaccination", image: visitImages.vaccination },
  { key: "surgery", image: visitImages.surgery },
  { key: "xray", image: visitImages.xray },
];

// "Inför ett besök hos oss" from the clinic's site: practical facts first,
// then vaccination, surgery and SKK X-rays with text and photo alternating
// sides, as on the original page.
export default async function VisitPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("visit");
  const facts = t.raw("facts") as { title: string; body: string }[];

  return (
    <>
      <PageBanner name="meadow" />

      <div className="site-container grid gap-12 py-14 lg:grid-cols-[1.2fr_1fr] lg:gap-16 lg:py-20">
        <div>
          <Eyebrow>{t("eyebrow")}</Eyebrow>
          <h1 className="heading-xl mt-4">{t("title")}</h1>
          <p className="mt-5 text-lg text-ink">{t("intro")}</p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2">
            {facts.map((fact, i) => {
              const Icon = FACT_ICONS[i] ?? BadgeCheck;
              return (
                <li key={fact.title} className="card p-5">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-800">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  <h2 className="mt-4 text-lg font-bold text-ink">{fact.title}</h2>
                  <p className="mt-1.5 text-[0.9375rem] leading-relaxed text-ink-muted">{fact.body}</p>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="lg:sticky lg:top-8 lg:self-start">
          <Image
            src={visitImages.reception.src}
            alt={t("receptionAlt")}
            width={visitImages.reception.width}
            height={visitImages.reception.height}
            sizes="(min-width: 1024px) 480px, 100vw"
            className="photo h-auto w-full"
            priority
          />
        </div>
      </div>

      <div className="bg-pattern">
        <div className="site-container space-y-16 py-16 lg:space-y-24 lg:py-24">
          {SECTIONS.map(({ key, image }, i) => {
            const paragraphs = t.raw(`${key}.paragraphs`) as string[];
            return (
              <section key={key} className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16" aria-labelledby={`visit-${key}`}>
                <div className={i % 2 === 0 ? "lg:order-2" : undefined}>
                  <h2 id={`visit-${key}`} className="heading-lg">{t(`${key}.title`)}</h2>
                  <div className="prose-clinic mt-5">
                    {paragraphs.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                </div>
                <Image
                  src={image.src}
                  alt={t(`${key}.imageAlt`)}
                  width={image.width}
                  height={image.height}
                  sizes="(min-width: 1024px) 420px, 90vw"
                  className={`photo mx-auto h-auto w-full max-w-md ${i % 2 === 0 ? "lg:order-1" : ""}`}
                />
              </section>
            );
          })}
        </div>
      </div>

      <section className="site-container py-16 text-center lg:py-20" aria-labelledby="visit-more">
        <h2 id="visit-more" className="heading-lg">{t("moreTitle")}</h2>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/faq" className="btn btn-primary">{t("faqLink")}</Link>
          <Link href="/contact" className="btn btn-dark">{t("contactLink")}</Link>
        </div>
      </section>
    </>
  );
}
