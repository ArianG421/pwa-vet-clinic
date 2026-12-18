import Image from "next/image";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowRight, Check, Phone } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import { getServiceCategories } from "@/lib/data/services";
import { RevealOnScroll } from "@/components/reveal-on-scroll";
import { HomeHero, type HeroSlide } from "@/components/site/home-hero";
import { ServiceCards } from "@/components/site/service-cards";
import { Eyebrow } from "@/components/site/paw-icon";
import { SocialPreviews } from "@/components/social-previews";
import { JsonLd } from "@/components/json-ld";
import { site } from "@/lib/site";
import { dogOutline, heroImages, homeIntroImage } from "@/lib/site-images";
import { routing } from "@/lib/i18n/routing";
import { clinicJsonLd, pageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "site" });
  // No title: the layout's default title (with "Vellinge") is the home page's.
  return pageMetadata({ path: "/", locale, description: t("description") });
}

// Home page in the clinic's template: photo slider, introduction with
// opening hours, "about the clinic", the eight service cards, then our own
// additions (offers and the customer portal) and the social media cards.
export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("home");
  const tServices = await getTranslations("services");

  const categories = getServiceCategories((key) => tServices(key));
  const slideTexts = t.raw("hero.slides") as { eyebrow: string; heading: string }[];
  const slides: HeroSlide[] = slideTexts.map((s, i) => ({ ...s, image: heroImages[i % heroImages.length] }));
  const aboutBullets = t.raw("about.bullets") as string[];
  const portalBullets = t.raw("portalPitch.bullets") as string[];

  return (
    <>
      <JsonLd data={clinicJsonLd(locale)} />

      <HomeHero
        slides={slides}
        labels={{
          region: t("hero.region"),
          previous: t("hero.previous"),
          next: t("hero.next"),
          goTo: t.raw("hero.goTo") as string,
          pause: t("hero.pause"),
          play: t("hero.play"),
          cta: t("hero.cta"),
        }}
      />

      <section className="site-container grid items-center gap-12 py-16 lg:grid-cols-2 lg:gap-16 lg:py-24">
        <RevealOnScroll>
          <h2 className="heading-xl max-w-xl">{t("intro.heading")}</h2>
          <p className="mt-5 text-lg text-ink">{t("intro.lead")}</p>
          <p className="mt-4 leading-relaxed text-ink-muted">
            {t.rich("intro.body", {
              contact: (chunks) => (
                <Link href="/contact" className="font-semibold text-ink underline-offset-2 hover:underline">
                  {chunks}
                </Link>
              ),
            })}
          </p>
          <h3 className="mt-8 text-2xl font-bold text-ink">{t("intro.hoursHeading")}</h3>
          <p className="mt-3 text-ink-muted">{t("intro.hours")}</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link href="/services/emergency" className="btn btn-primary">
              {t("intro.emergency")}
            </Link>
            <a href={site.phoneHref} className="btn btn-dark">
              <Phone className="h-4 w-4" aria-hidden />
              {t("intro.call", { phone: site.phone })}
            </a>
          </div>
        </RevealOnScroll>
        <RevealOnScroll delayMs={120} className="relative">
          <div className="photo-blob relative aspect-[3/2] overflow-hidden shadow-[0_30px_60px_-30px_rgba(45,46,51,0.45)]">
            <Image
              src={homeIntroImage.src}
              alt={t("intro.imageAlt")}
              fill
              sizes="(min-width: 1024px) 560px, 100vw"
              className="object-cover"
            />
          </div>
          <Image
            src={dogOutline.src}
            alt=""
            width={140}
            height={113}
            className="absolute -bottom-12 -right-4 hidden opacity-25 invert lg:block"
          />
        </RevealOnScroll>
      </section>

      <section className="site-container pb-16 lg:pb-24">
        <RevealOnScroll className="mx-auto max-w-2xl">
          <Eyebrow paw={false}>{t("about.eyebrow")}</Eyebrow>
          <h2 className="heading-xl mt-4">{t("about.heading")}</h2>
          <div className="prose-clinic mt-6">
            <p>{t("about.p1")}</p>
            <p>{t("about.p2")}</p>
            <ul>
              {aboutBullets.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <p>{t("about.p3")}</p>
            <p>{t("about.p4")}</p>
          </div>
          <Link href="/about" className="mt-6 inline-flex items-center gap-1.5 font-heading font-bold text-brand-700 hover:text-brand-800">
            {t("about.more")} <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </RevealOnScroll>
      </section>

      <section className="site-container pb-20 lg:pb-28">
        <RevealOnScroll className="mx-auto max-w-3xl text-center">
          <Eyebrow className="justify-center">{t("services.eyebrow")}</Eyebrow>
          <h2 className="heading-xl mt-4">{t("services.heading")}</h2>
        </RevealOnScroll>
        <RevealOnScroll delayMs={80} className="mt-12">
          <ServiceCards categories={categories} />
        </RevealOnScroll>
      </section>

      <section className="bg-pattern">
        <div className="site-container grid items-center gap-10 py-20 lg:grid-cols-2 lg:gap-16">
          <RevealOnScroll>
            <Eyebrow>{t("portalPitch.eyebrow")}</Eyebrow>
            <h2 className="heading-lg mt-4">{t("portalPitch.heading")}</h2>
            <p className="mt-4 leading-relaxed text-ink-muted">{t("portalPitch.body", { shortName: site.shortName })}</p>
            <ul className="mt-6 space-y-3">
              {portalBullets.map((item) => (
                <li key={item} className="flex items-start gap-3 text-ink">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-700 text-white">
                    <Check className="h-3 w-3" aria-hidden />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <Link href="/login" className="btn btn-primary mt-8">
              {t("portalPitch.createAccount")}
            </Link>
          </RevealOnScroll>
          <RevealOnScroll delayMs={120} className="rounded-3xl bg-white p-8 shadow-[0_20px_50px_-25px_rgba(45,46,51,0.35)] sm:p-10">
            <Eyebrow>{t("portalPitch.dealTitle")}</Eyebrow>
            <p className="mt-4 font-heading text-2xl font-bold text-ink">{t("portalPitch.dealHeading")}</p>
            <p className="mt-3 leading-relaxed text-ink-muted">{t("portalPitch.dealBody")}</p>
            <Link href="/offers" className="btn btn-dark mt-7">
              {t("portalPitch.dealLink")}
            </Link>
          </RevealOnScroll>
        </div>
      </section>

      <section className="site-container py-20">
        <RevealOnScroll>
          <h2 className="font-heading text-3xl font-bold text-accent-500 sm:text-[2.25rem]">{t("social.heading")}</h2>
          <p className="mt-3 max-w-2xl text-ink-muted">{t("social.body")}</p>
          <div className="mt-8">
            <SocialPreviews />
          </div>
        </RevealOnScroll>
      </section>
    </>
  );
}
