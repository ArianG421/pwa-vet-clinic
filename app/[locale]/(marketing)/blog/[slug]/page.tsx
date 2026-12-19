import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ArrowLeft, CalendarDays, Clock } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import { Eyebrow } from "@/components/site/paw-icon";
import { PostBody } from "@/components/blog/post-body";
import { formatPostDate } from "@/components/blog/post-card";
import { getPublishedPost } from "@/lib/server/blog";
import { readingMinutes } from "@/lib/blog";
import { absoluteUrl, pageMetadata } from "@/lib/seo";
import { site } from "@/lib/site";

// Rendered per request (a quick read as an anonymous visitor), so a new or
// changed post shows at once and an unknown address answers 404.
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ locale: string; slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = await getPublishedPost(slug, locale);
  if (!post) return {};
  const base = pageMetadata({ path: `/blog/${post.slug}`, locale, title: post.title, description: post.excerpt || post.title });
  return {
    ...base,
    openGraph: {
      ...base.openGraph,
      type: "article",
      publishedTime: post.publishedAt ?? undefined,
      modifiedTime: post.updatedAt,
      ...(post.imageUrl ? { images: [{ url: post.imageUrl, alt: post.imageAlt || post.title }] } : {}),
    },
  };
}

export default async function BlogPostPage({ params }: Params) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const post = await getPublishedPost(slug, locale);
  if (!post) notFound();
  const t = await getTranslations("blog");
  const date = formatPostDate(post.publishedAt, locale);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt || undefined,
    image: post.imageUrl ?? undefined,
    datePublished: post.publishedAt ?? undefined,
    dateModified: post.updatedAt,
    inLanguage: locale === "sv" ? "sv-SE" : "en-GB",
    mainEntityOfPage: absoluteUrl(`/blog/${post.slug}`, locale),
    author: { "@type": "Organization", name: site.name },
    publisher: { "@type": "Organization", name: site.name },
  };

  return (
    <article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <header className="bg-pattern">
        <div className="site-container py-12 lg:py-16">
          <Link href="/blog" className="-my-1 inline-flex items-center gap-1.5 py-1 font-heading text-sm font-bold text-brand-800 hover:text-brand-700">
            <ArrowLeft className="h-4 w-4" aria-hidden /> {t("back")}
          </Link>
          <div className="mt-6 max-w-3xl">
            <Eyebrow>{t("eyebrow")}</Eyebrow>
            <h1 className="heading-xl mt-4">{post.title}</h1>
            <p className="mt-5 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold text-ink-muted">
              {date && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4 text-accent-700" aria-hidden />
                  <time dateTime={post.publishedAt ?? undefined}>{date}</time>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-accent-700" aria-hidden />
                {t("minutes", { count: readingMinutes(post.body) })}
              </span>
            </p>
          </div>
        </div>
      </header>

      <div className="site-container py-12 lg:py-16">
        <div className="mx-auto max-w-3xl">
          {post.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element -- public Supabase image, as for offers
            <img src={post.imageUrl} alt={post.imageAlt} className="photo mb-10 h-auto w-full" />
          )}
          {post.excerpt && <p className="mb-8 text-lg font-medium leading-relaxed text-ink">{post.excerpt}</p>}
          <PostBody body={post.body} />

          <aside className="card bg-card-pattern mt-14 p-7 text-center sm:p-9">
            <h2 className="heading-lg">{t("bookTitle")}</h2>
            <p className="mt-3 text-ink-muted">{t("bookBody", { phone: site.phone })}</p>
            <Link href="/book" className="btn btn-primary mt-6">{t("bookButton")}</Link>
          </aside>
        </div>
      </div>
    </article>
  );
}
