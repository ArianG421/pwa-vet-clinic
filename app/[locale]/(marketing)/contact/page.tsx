import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Image from "next/image";
import { Clock, Mail, MapPin, Navigation, Phone } from "lucide-react";
import { PageBanner } from "@/components/site/page-banner";
import { Eyebrow } from "@/components/site/paw-icon";
import { petsIllustration } from "@/lib/site-images";
import { ContactForm } from "@/components/contact-form";
import { site } from "@/lib/site";
import { routing } from "@/lib/i18n/routing";
import { clinicJsonLd, pageMetadata } from "@/lib/seo";
import { JsonLd } from "@/components/json-ld";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  const tSeo = await getTranslations({ locale, namespace: "seo" });
  return pageMetadata({ path: "/contact", locale, title: tSeo("contact"), description: t("body") });
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("contact");
  const tSite = await getTranslations("site");
  const hours = tSite.raw("hours") as { label: string; value: string }[];
  const mapQuery = encodeURIComponent(`${site.name}, ${site.address.line1}, ${site.address.line2}`);
  const googleMaps = `https://www.google.com/maps/search/?api=1&query=${mapQuery}`;
  const appleMaps = `https://maps.apple.com/?q=${mapQuery}`;

  return (
    <>
      <JsonLd data={clinicJsonLd(locale)} />
      <PageBanner name="field" />

      <div className="site-container py-14 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow className="justify-center">{t("eyebrow")}</Eyebrow>
          <h1 className="heading-xl mt-4">{t("title")}</h1>
          <p className="mt-5 leading-relaxed text-ink-muted">{t("body")}</p>
        </div>

        <div className="mt-12 grid gap-8 lg:grid-cols-2">
          {/* Links rather than an embedded map: an embed would load the map
              provider's scripts and cookies for every visitor. */}
          <section id="find-us" aria-labelledby="find-us-heading" className="scroll-mt-8 rounded-3xl bg-brand-50 p-8 sm:p-10">
            <h2 id="find-us-heading" className="flex items-center gap-2 font-heading text-2xl font-bold text-ink">
              <Navigation className="h-6 w-6 text-brand-700" aria-hidden /> {t("findUs.heading")}
            </h2>
            <p className="mt-3 leading-relaxed text-ink-muted">{t("findUs.body")}</p>
            <address className="mt-4 not-italic leading-relaxed text-ink">
              {site.name}
              <br />
              {site.address.line1}
              <br />
              {site.address.line2}
            </address>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a href={googleMaps} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
                {t("findUs.google")}
              </a>
              <a href={appleMaps} target="_blank" rel="noopener noreferrer" className="btn btn-light">
                {t("findUs.apple")}
              </a>
            </div>
            <p className="mt-4 text-sm text-ink-muted">{t("findUs.note")}</p>
          </section>

          <div className="bg-card-pattern relative overflow-hidden rounded-3xl p-8 sm:p-10 sm:pb-40">
            <h2 className="font-heading text-2xl font-bold text-ink">{t("detailsHeading")}</h2>
            <ul className="mt-6 space-y-5">
              <li className="flex items-start gap-4">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" aria-hidden />
                <div>
                  <p className="font-heading font-bold text-ink">{t("address")}</p>
                  <p className="text-ink-muted">{site.address.line1}, {site.address.line2}</p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" aria-hidden />
                <div>
                  <p className="font-heading font-bold text-ink">{t("phone")}</p>
                  <a href={site.phoneHref} className="text-ink-muted hover:text-brand-700">{site.phone}</a>
                  <p className="text-sm text-ink-muted">{t("phoneHours")}</p>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" aria-hidden />
                <div>
                  <p className="font-heading font-bold text-ink">{t("hours")}</p>
                  <ul className="text-ink-muted">
                    {hours.map((h) => (
                      <li key={h.label}>
                        {h.label}: {h.value}
                      </li>
                    ))}
                  </ul>
                </div>
              </li>
              <li className="flex items-start gap-4">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" aria-hidden />
                <div>
                  <p className="font-heading font-bold text-ink">{t("email")}</p>
                  <a href={`mailto:${site.email}`} className="break-all text-ink-muted hover:text-brand-700">{site.email}</a>
                </div>
              </li>
            </ul>
            <Image
              src={petsIllustration.src}
              alt=""
              width={petsIllustration.width}
              height={petsIllustration.height}
              className="mt-6 h-auto w-44 sm:absolute sm:bottom-6 sm:right-6 sm:mt-0"
            />
          </div>
        </div>
      </div>

      <section className="bg-pattern" aria-labelledby="contact-form-heading">
        <div className="site-container py-16 lg:py-20">
          <div className="mx-auto max-w-2xl">
            <div className="text-center">
              <Eyebrow className="justify-center">{t("formEyebrow")}</Eyebrow>
              <h2 id="contact-form-heading" className="heading-lg mt-4">{t("sendMessage")}</h2>
              <p className="mt-3 text-ink-muted">{t("respondNote")}</p>
            </div>
            <div className="mt-10 rounded-3xl bg-white p-6 shadow-[0_20px_50px_-30px_rgba(45,46,51,0.35)] sm:p-10">
              <ContactForm />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
