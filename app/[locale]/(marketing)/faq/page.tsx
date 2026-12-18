import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getFaqByGroup } from "@/lib/data/faq";
import { FaqAccordion } from "@/components/faq-accordion";
import { PageBanner } from "@/components/site/page-banner";
import { Eyebrow } from "@/components/site/paw-icon";
import { Link } from "@/lib/i18n/navigation";
import { site } from "@/lib/site";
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
  const t = await getTranslations({ locale, namespace: "faq" });
  const tSeo = await getTranslations({ locale, namespace: "seo" });
  return pageMetadata({ path: "/faq", locale, title: tSeo("faq"), description: t("body") });
}

export default async function FaqPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("faq");
  const groups = getFaqByGroup((key) => t(key));

  return (
    <>
      <PageBanner name="meadow" />
      <div className="site-container py-14 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow className="justify-center">{t("eyebrow")}</Eyebrow>
          <h1 className="heading-xl mt-4">{t("title")}</h1>
          <p className="mt-5 leading-relaxed text-ink-muted">{t("body")}</p>
        </div>

        <div className="mt-14 space-y-14">
          {groups.map((group) => {
            const half = Math.ceil(group.items.length / 2);
            return (
              <section key={group.group} aria-labelledby={`faq-${group.group}`}>
                <h2 id={`faq-${group.group}`} className="font-heading text-2xl font-bold text-ink">
                  {group.heading}
                </h2>
                <div className="mt-6 grid gap-x-12 md:grid-cols-2">
                  <FaqAccordion items={group.items.slice(0, half)} />
                  {group.items.length > 1 && (
                    <div className="-mt-px md:mt-0">
                      <FaqAccordion items={group.items.slice(half)} />
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>

        <div className="bg-pattern mt-20 flex flex-col items-center gap-5 rounded-3xl px-6 py-12 text-center">
          <h2 className="heading-lg">{t("moreHeading")}</h2>
          <p className="max-w-xl text-ink-muted">{t("moreBody")}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/contact" className="btn btn-primary">{t("contactCta")}</Link>
            <a href={site.phoneHref} className="btn btn-dark">{t("callCta", { phone: site.phone })}</a>
          </div>
        </div>
      </div>
    </>
  );
}
