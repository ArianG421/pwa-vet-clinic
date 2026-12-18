import type { MetadataRoute } from "next";
import { routing } from "@/lib/i18n/routing";
import { absoluteUrl, PUBLIC_PATHS } from "@/lib/seo";

// Public pages only. Portal, CRM, sign-in and account pages are left out and
// marked noindex (next.config.ts).

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.flatMap((path) =>
    routing.locales.map((locale) => ({
      url: absoluteUrl(path, locale),
      changeFrequency: path === "/offers" ? ("weekly" as const) : ("monthly" as const),
      priority: path === "/" ? 1 : path.startsWith("/services") || path === "/offers" ? 0.8 : 0.5,
      alternates: {
        languages: Object.fromEntries(
          routing.locales.map((l) => [l === "sv" ? "sv-SE" : l, absoluteUrl(path, l)])
        ),
      },
    }))
  );
}
