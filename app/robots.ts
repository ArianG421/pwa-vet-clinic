import type { MetadataRoute } from "next";
import { isIndexable, siteUrl } from "@/lib/seo";

// Crawlers may read every public page; private areas are disallowed (they
// also require sign-in and send noindex). While the site is not indexable
// (SITE_INDEXABLE unset), pages carry a noindex robots tag instead of a
// Disallow here, because a crawler must be able to read a page to see that
// it should not be indexed.
export default function robots(): MetadataRoute.Robots {
  const privateAreas = ["/portal", "/sv/portal", "/crm", "/sv/crm", "/auth/", "/api/", "/mfa", "/sv/mfa"];
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: privateAreas }],
    ...(isIndexable() ? { sitemap: `${siteUrl()}/sitemap.xml` } : {}),
  };
}
