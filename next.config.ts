import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { buildSecurityHeaders } from "./lib/security-headers";

const withNextIntl = createNextIntlPlugin("./lib/i18n/request.ts");

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Avatar uploads go through a server action; the limit is 3 MB
      // (lib/server/images.ts) plus room for the multipart encoding.
      bodySizeLimit: "4mb",
    },
  },
  // Membership plans were replaced by offers and the deal of the month
  // (step 4). Temporary redirects, so old links and bookmarks keep working
  // while the clinic confirms the change.
  async redirects() {
    return [
      { source: "/pricing", destination: "/offers", permanent: false },
      { source: "/sv/pricing", destination: "/sv/offers", permanent: false },
      { source: "/portal/subscription", destination: "/portal/offers", permanent: false },
      { source: "/sv/portal/subscription", destination: "/sv/portal/offers", permanent: false },
    ];
  },
  // Evaluated at build time: NEXT_PUBLIC_SUPABASE_URL and
  // NEXT_PUBLIC_PROVET_BOOKING_URL must be set in the build environment so
  // their origins end up in the CSP.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: buildSecurityHeaders({
          supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
          provetBookingUrl: process.env.NEXT_PUBLIC_PROVET_BOOKING_URL,
          isDev: process.env.NODE_ENV === "development",
        }),
      },
      // Private and account pages are never indexed, on top of requiring
      // sign-in. A header covers every response, including redirects.
      {
        source: "/:locale(sv)?/:area(portal|crm|login|register|reset-password|mfa)/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
      {
        source: "/auth/:path*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default withNextIntl(nextConfig);
