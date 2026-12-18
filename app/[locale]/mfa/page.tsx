import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { MfaForm } from "@/components/auth/mfa-form";
import { redirect } from "@/lib/i18n/navigation";
import { safeRedirectPath } from "@/lib/safe-redirect";
import { getAuthContext } from "@/lib/server/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "mfa" });
  return { title: t("verifyTitle"), robots: { index: false, follow: false } };
}

export default async function MfaPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ redirect?: string }>;
}) {
  const { locale } = await params;
  const { redirect: target } = await searchParams;
  // proxy.ts already requires a session here; this is defence in depth.
  if (isSupabaseConfigured && !(await getAuthContext())) {
    redirect({ href: { pathname: "/login", query: { redirect: "/mfa" } }, locale });
  }
  return <MfaForm redirect={safeRedirectPath(target, "/crm")} />;
}
