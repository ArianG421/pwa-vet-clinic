import type { Metadata } from "next";
import { ArrowRight, Gift, History } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/lib/i18n/navigation";
import { ProvetBookingEmbed } from "@/components/provet-booking-embed";
import { routing } from "@/lib/i18n/routing";
import { pageMetadata } from "@/lib/seo";
import { PageBanner } from "@/components/site/page-banner";
import { Eyebrow } from "@/components/site/paw-icon";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "book" });
  const tSeo = await getTranslations({ locale, namespace: "seo" });
  return pageMetadata({ path: "/book", locale, title: tSeo("book"), description: t("body") });
}

export default async function BookPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("book");

  return (
    <>
      <PageBanner name="bridge" />
      <div className="site-container py-14 lg:py-20">
        <div className="mx-auto max-w-4xl">
          <Eyebrow>{t("eyebrow")}</Eyebrow>
          <h1 className="heading-xl mt-4">{t("title")}</h1>
          <p className="mt-5 max-w-2xl leading-relaxed text-ink-muted">{t("body")}</p>

          <div className="mt-10">
            <ProvetBookingEmbed />
          </div>

          <div className="bg-card-pattern mt-10 flex flex-col gap-5 rounded-3xl p-8 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white text-brand-700 shadow-sm">
                <Gift className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <p className="font-heading text-lg font-bold text-ink">{t("accountPitchTitle")}</p>
                <p className="mt-1 flex items-center gap-1.5 text-ink-muted">
                  <History className="h-4 w-4 shrink-0" aria-hidden /> {t("accountPitchBody")}
                </p>
              </div>
            </div>
            <Link href="/login" className="btn btn-primary shrink-0">
              {t("createAccount")} <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
