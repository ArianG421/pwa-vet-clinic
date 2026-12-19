import { setRequestLocale } from "next-intl/server";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SiteAssistant } from "@/components/site-assistant";
import { getAssistantIndex } from "@/lib/data/assistant-index";

// The locale comes from the URL, not from getLocale(): getLocale() reads the
// request headers, which made every public page render on every request
// instead of being served statically (C68).
export default async function MarketingLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const assistantIndex = await getAssistantIndex(locale);

  return (
    <>
      <SiteHeader />
      <main id="main-content" className="flex-1">{children}</main>
      <SiteFooter />
      <SiteAssistant index={assistantIndex} />
    </>
  );
}
