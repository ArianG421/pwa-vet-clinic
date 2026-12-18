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
    ];
  },
};

export default withNextIntl(nextConfig);
