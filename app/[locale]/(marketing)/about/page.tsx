import Image from "next/image";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Cat, Dog, Microscope, ShieldCheck } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import { PageBanner } from "@/components/site/page-banner";
import { Eyebrow } from "@/components/site/paw-icon";
import { aboutImage } from "@/lib/site-images";
import { routing } from "@/lib/i18n/routing";
import { pageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "about" });
  const tSeo = await getTranslations({ locale, namespace: "seo" });
  return pageMetadata({ path: "/about", locale, title: tSeo("about"), description: t("vision") });
}

const FACILITY_ICONS = {
  dogCatAreas: Dog,
  labImaging: Microscope,
  anaesthesia: ShieldCheck,
  fearFree: Cat,
} as const;

// "Om oss" in the clinic's subpage template: banner, text on the left and a
// rounded photo on the right, then the clinic's facilities.
export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("about");
  const paragraphs = t.raw("paragraphs") as string[];
  const facilityKeys = Object.keys(FACILITY_ICONS) as (keyof typeof FACILITY_ICONS)[];

  return (
    <>
      <PageBanner name="bridge" />

      <div className="site-container grid gap-12 py-14 lg:grid-cols-2 lg:gap-16 lg:py-20">
        <div>
          <Eyebrow>{t("eyebrow")}</Eyebrow>
          <h1 className="heading-xl mt-4">{t("title")}</h1>
          <div className="prose-clinic mt-6">
            <p className="text-lg text-ink">{t("vision")}</p>
            {paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
            <p className="font-heading text-xl font-bold text-ink">{t("welcome")}</p>
          </div>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/team" className="btn btn-primary">{t("teamLink")}</Link>
            <Link href="/contact" className="btn btn-dark">{t("contactLink")}</Link>
          </div>
        </div>
        <div className="lg:sticky lg:top-8 lg:self-start">
          <Image
            src={aboutImage.src}
            alt={t("imageAlt")}
            width={aboutImage.width}
            height={aboutImage.height}
            sizes="(min-width: 1024px) 560px, 100vw"
            className="photo h-auto w-full"
            priority
          />
        </div>
      </div>

      <section className="bg-pattern" aria-labelledby="facility-heading">
        <div className="site-container py-16 lg:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <Eyebrow className="justify-center">{t("facilityEyebrow")}</Eyebrow>
            <h2 id="facility-heading" className="heading-lg mt-4">{t("facilityHeading")}</h2>
            <p className="mt-4 leading-relaxed text-ink-muted">{t("facilityBody")}</p>
          </div>
          <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {facilityKeys.map((key) => {
              const Icon = FACILITY_ICONS[key];
              return (
                <li key={key} className="rounded-3xl bg-white p-7 shadow-[0_18px_40px_-28px_rgba(45,46,51,0.4)]">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-800">
                    <Icon className="h-6 w-6" aria-hidden />
                  </span>
                  <h3 className="mt-5 text-lg font-bold text-ink">{t(`facilityHighlights.${key}.title`)}</h3>
                  <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-muted">{t(`facilityHighlights.${key}.detail`)}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </>
  );
}
