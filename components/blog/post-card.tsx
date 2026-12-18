import { ArrowRight, PawPrint } from "lucide-react";
import { Link } from "@/lib/i18n/navigation";
import type { LocalizedPost } from "@/lib/blog";

export function formatPostDate(iso: string | null, locale: string) {
  if (!iso) return null;
  return new Intl.DateTimeFormat(locale === "sv" ? "sv-SE" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Stockholm",
  }).format(new Date(iso));
}

export function PostCard({ post, locale, readMore }: { post: LocalizedPost; locale: string; readMore: string }) {
  const date = formatPostDate(post.publishedAt, locale);
  return (
    <article className="card group flex h-full flex-col overflow-hidden">
      <Link href={`/blog/${post.slug}`} className="flex h-full flex-col focus-visible:outline-none" aria-label={post.title}>
        <div className="relative aspect-[16/10] overflow-hidden bg-brand-50">
          {post.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- public Supabase image, as for offers
            <img
              src={post.imageUrl}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-brand-700">
              <PawPrint className="h-12 w-12" aria-hidden />
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col p-6">
          {date && <time dateTime={post.publishedAt ?? undefined} className="text-sm font-semibold text-accent-700">{date}</time>}
          <h2 className="mt-2 text-xl font-bold leading-snug text-ink group-hover:text-brand-800">{post.title}</h2>
          {post.excerpt && <p className="mt-3 line-clamp-3 text-[0.9375rem] leading-relaxed text-ink-muted">{post.excerpt}</p>}
          <span className="mt-auto inline-flex items-center gap-1.5 pt-5 font-heading text-sm font-bold text-brand-800">
            {readMore} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
          </span>
        </div>
      </Link>
    </article>
  );
}
