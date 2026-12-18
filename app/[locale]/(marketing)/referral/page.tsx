import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Mail, Stethoscope } from "lucide-react";
import { PageBanner } from "@/components/site/page-banner";
import { Eyebrow } from "@/components/site/paw-icon";
import { routing } from "@/lib/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "referral" });
  const tSeo = await getTranslations({ locale, namespace: "seo" });
  return pageMetadata({ path: "/referral", locale, title: tSeo("referral"), description: t("intro") });
}

// "Remiss" for other clinics. Referrals are sent by email, as today; a form
// with attachments (medical records) would need its own security review.
export default async function ReferralPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("referral");
  const areas = t.raw("areas") as string[];
  const steps = t.raw("steps") as string[];
  const mailto = `mailto:${site.referralEmail}?subject=${encodeURIComponent(t("title"))}`;

  return (
    <>
      <PageBanner name="bridge" />

      <div className="site-container grid gap-12 py-14 lg:grid-cols-2 lg:gap-16 lg:py-20">
        <div>
          <Eyebrow>{t("eyebrow")}</Eyebrow>
          <h1 className="heading-xl mt-4">{t("title")}</h1>
          <p className="mt-6 text-lg text-ink">{t("intro")}</p>
          <ul className="mt-6 space-y-3">
            {areas.map((area) => (
              <li key={area} className="flex items-center gap-3 font-heading text-lg font-semibold text-ink">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-800">
                  <Stethoscope className="h-5 w-5" aria-hidden />
                </span>
                {area}
              </li>
            ))}
          </ul>
          <p className="mt-8 text-ink-muted">{t("closing")}</p>
        </div>

        <section className="card bg-card-pattern p-7 sm:p-9 lg:self-start" aria-labelledby="referral-how">
          <h2 id="referral-how" className="heading-lg">{t("howTitle")}</h2>
          <ol className="mt-6 space-y-4">
            {steps.map((step, i) => (
              <li key={step} className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-700 font-heading font-bold text-white">
                  {i + 1}
                </span>
                <span className="pt-1.5 text-ink">
                  {step.split("{email}").map((part, j) =>
                    j === 0 ? part : (
                      <span key={j}>
                        <a href={mailto} className="font-semibold text-brand-700 underline underline-offset-2 [overflow-wrap:anywhere]">
                          {site.referralEmail}
                        </a>
                        {part}
                      </span>
                    )
                  )}
                </span>
              </li>
            ))}
          </ol>
          <a href={mailto} className="btn btn-primary mt-8 inline-flex items-center gap-2">
            <Mail className="h-4 w-4" aria-hidden /> {t("emailButton")}
          </a>
          <p className="mt-5 text-sm text-ink-muted">
            {t("questions", { phone: site.phone })}
          </p>
        </section>
      </div>
    </>
  );
}
