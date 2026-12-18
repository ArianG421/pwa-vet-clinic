import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/quicksand";
import "../globals.css";
import { site } from "@/lib/site";
import { isIndexable, siteUrl } from "@/lib/seo";
import { routing } from "@/lib/i18n/routing";
import { RegisterServiceWorker } from "@/components/register-sw";
import { ScrollToTop } from "@/components/scroll-to-top";
import { InstallPrompt } from "@/components/install-prompt";
import { SessionGuard } from "@/components/session-guard";
import { GlobalLoader } from "@/lib/hooks/use-leave-page";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "site" });

  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: t("metaTitle"),
      template: `%s | ${site.shortName}`,
    },
    description: t("description"),
    // Set per environment, see lib/seo.ts. Private pages also send a
    // noindex header (next.config.ts) whatever this says.
    robots: isIndexable() ? { index: true, follow: true } : { index: false, follow: false },
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: site.shortName,
    },
    icons: {
      icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  setRequestLocale(locale);
  const t = await getTranslations("common");
  const messages = await getMessages();

  return (
    <html lang={locale} className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <a href="#main-content" className="skip-link">
          {t("skipToContent")}
        </a>
        <NextIntlClientProvider locale={locale} messages={messages}>
          {children}
          <InstallPrompt />
          {/* Inside the provider: the loader shows translated text. */}
          <GlobalLoader />
        </NextIntlClientProvider>
        <ScrollToTop />
        <RegisterServiceWorker />
        <SessionGuard />
      </body>
    </html>
  );
}
