import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PageBanner } from "@/components/site/page-banner";
import { Eyebrow } from "@/components/site/paw-icon";
import { PostCard } from "@/components/blog/post-card";
import { getPublishedPosts } from "@/lib/server/blog";
import { routing } from "@/lib/i18n/routing";
import { pageMetadata } from "@/lib/seo";

// Cached and refreshed when staff save a post (lib/server/actions/blog.ts),
// with an hourly refresh as a fallback.
export const revalidate = 3600;

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "blog" });
  const tSeo = await getTranslations({ locale, namespace: "seo" });
  return pageMetadata({ path: "/blog", locale, title: tSeo("blog"), description: t("intro") });
}

export default async function BlogPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("blog");
  const posts = await getPublishedPosts(locale);

  return (
    <>
      <PageBanner name="field" />
      <div className="site-container py-14 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow className="justify-center">{t("eyebrow")}</Eyebrow>
          <h1 className="heading-xl mt-4">{t("title")}</h1>
          <p className="mt-5 leading-relaxed text-ink-muted">{t("intro")}</p>
        </div>
        {posts.length === 0 ? (
          <p className="mt-12 text-center text-ink-muted">{t("empty")}</p>
        ) : (
          <ul className="mx-auto mt-12 grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <li key={post.id}>
                <PostCard post={post} locale={locale} readMore={t("readMore")} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
