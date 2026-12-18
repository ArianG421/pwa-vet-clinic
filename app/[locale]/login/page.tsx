import { Suspense } from "react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { LoginForm } from "@/components/login-form";
import { PawLoader } from "@/components/paw-loader";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "login" });
  return { title: t("title"), description: t("subtitle"), robots: { index: false, follow: false } };
}

export default function LoginPage() {
  // "Already signed in → leave the login page" is handled in proxy.ts, for
  // page loads only. Doing it here also fired when the sign-in server action
  // re-rendered this page, and that redirect raced the form's own page load.

  return (
    <Suspense fallback={<PawLoader />}>
      <LoginForm />
    </Suspense>
  );
}
