import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { RegisterForm } from "@/components/auth/register-form";
import { redirect } from "@/lib/i18n/navigation";
import { getAuthContext } from "@/lib/server/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "register" });
  return { title: t("title"), description: t("subtitle"), robots: { index: false, follow: false } };
}

export default async function RegisterPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (isSupabaseConfigured && (await getAuthContext())) redirect({ href: "/portal", locale });
  return <RegisterForm />;
}
