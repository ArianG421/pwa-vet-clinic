import type { MetadataRoute } from "next";
import { routing } from "@/lib/i18n/routing";
import { absoluteUrl, PUBLIC_PATHS } from "@/lib/seo";
import { getPublishedSlugs } from "@/lib/server/blog";

// Public pages only. Portal, CRM, sign-in and account pages are left out and
// marked noindex (next.config.ts). Blog posts are read from the database and
// the sitemap is refreshed when staff save a post.
export const revalidate = 3600;

function entry(path: string, extra: Partial<MetadataRoute.Sitemap[number]>): MetadataRoute.Sitemap {
  return routing.locales.map((locale) => ({
    url: absoluteUrl(path, locale),
    alternates: {
      languages: Object.fromEntries(routing.locales.map((l) => [l === "sv" ? "sv-SE" : l, absoluteUrl(path, l)])),
    },
    ...extra,
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = PUBLIC_PATHS.flatMap((path) =>
    entry(path, {
      changeFrequency: path === "/offers" || path === "/blog" ? "weekly" : "monthly",
      priority: path === "/" ? 1 : path.startsWith("/services") || path === "/offers" ? 0.8 : 0.5,
    })
  );
  const posts = (await getPublishedSlugs()).flatMap(({ slug, updatedAt }) =>
    entry(`/blog/${slug}`, { lastModified: updatedAt, changeFrequency: "yearly", priority: 0.6 })
  );
  return [...pages, ...posts];
}
