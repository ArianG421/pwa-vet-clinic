import Image from "next/image";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Cat, Clock, HeartHandshake } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import { PageBanner } from "@/components/site/page-banner";
import { Eyebrow } from "@/components/site/paw-icon";
import { shopImage } from "@/lib/site-images";
import { routing } from "@/lib/i18n/routing";
import { pageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "shop" });
  const tSeo = await getTranslations({ locale, namespace: "seo" });
  return pageMetadata({ path: "/shop", locale, title: tSeo("shop"), description: t("intro") });
}

const BRANDS = ["Royal Canin", "Specific", "Monster", "Essential Foods", "Aptus", "Ceva", "Dechra", "Four Friends", "Trixie"];

type Item = { title: string; body: string };

function ItemList({ items }: { items: Item[] }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item.title}>
          <strong>{item.title}</strong> {item.body}
        </li>
      ))}
    </ul>
  );
}

// The clinic's pet shop ("Butik"): an information page about the shop in
// Vellinge. Nothing is sold online (e-commerce is outside the offer).
export default async function ShopPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("shop");

  return (
    <>
      <PageBanner name="meadow" />

      <div className="site-container py-14 lg:py-20">
        <Eyebrow>{t("eyebrow")}</Eyebrow>
        <h1 className="heading-xl mt-4 max-w-3xl">{t("title")}</h1>

        <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="prose-clinic">
            <p className="text-lg text-ink">{t("intro")}</p>
            <h2>{t("foodTitle")}</h2>
            <ItemList items={t.raw("food") as Item[]} />
            <p>{t("nutrition")}</p>
          </div>
          <div className="prose-clinic">
            <div className="rounded-3xl bg-accent-50 p-6">
              <p className="flex items-center gap-2 font-heading text-lg font-bold text-ink">
                <HeartHandshake className="h-5 w-5 text-accent-700" aria-hidden /> {t("guaranteeTitle")}
              </p>
              <p className="mt-2 text-ink">{t("guarantee")}</p>
            </div>
            <h2>{t("careTitle")}</h2>
            <ItemList items={t.raw("care") as Item[]} />
            <h2>{t("brandsTitle")}</h2>
            <ul className="!list-none !pl-0 flex flex-wrap gap-2">
              {BRANDS.map((brand) => (
                <li key={brand} className="!mt-0 rounded-full bg-brand-50 px-3.5 py-1.5 text-sm font-semibold text-brand-800">
                  {brand}
                </li>
              ))}
            </ul>
            <p className="flex items-start gap-2">
              <Cat className="mt-1 h-5 w-5 shrink-0 text-brand-700" aria-hidden /> {t("catRoom")}
            </p>
            <p className="flex items-start gap-2 font-semibold text-ink">
              <Clock className="mt-1 h-5 w-5 shrink-0 text-brand-700" aria-hidden /> {t("hours")}
            </p>
            <Link href="/contact#find-us" className="btn btn-primary !no-underline !text-white">{t("contactLink")}</Link>
          </div>
        </div>

        <Image
          src={shopImage.src}
          alt={t("imageAlt")}
          width={shopImage.width}
          height={shopImage.height}
          sizes="(min-width: 1280px) 1200px, 100vw"
          className="photo-blob mt-14 h-auto w-full"
        />
      </div>
    </>
  );
}
