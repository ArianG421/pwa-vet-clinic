import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getServiceCategories } from "@/lib/data/services";
import { PageBanner } from "@/components/site/page-banner";
import { ServiceCards } from "@/components/site/service-cards";
import { Eyebrow } from "@/components/site/paw-icon";
import { Link } from "@/lib/i18n/navigation";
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
  const t = await getTranslations({ locale, namespace: "servicesPage" });
  const tSeo = await getTranslations({ locale, namespace: "seo" });
  return pageMetadata({ path: "/services", locale, title: tSeo("services"), description: t("body") });
}

export default async function ServicesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("servicesPage");
  const tServices = await getTranslations("services");
  const categories = getServiceCategories((key) => tServices(key));

  return (
    <>
      <PageBanner name="field" />
      <div className="site-container py-14 lg:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <Eyebrow className="justify-center">{t("eyebrow")}</Eyebrow>
          <h1 className="heading-xl mt-4">{t("title")}</h1>
          <p className="mt-5 leading-relaxed text-ink-muted">{t("body")}</p>
        </div>
        <div className="mt-12">
          <ServiceCards categories={categories} headingLevel="h2" />
        </div>
        <div className="mt-14 flex flex-col items-center gap-4 text-center">
          <p className="text-ink-muted">{t("bookNote")}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/book" className="btn btn-primary">{t("book")}</Link>
            <Link href="/contact" className="btn btn-dark">{t("contact")}</Link>
          </div>
        </div>
      </div>
    </>
  );
}
