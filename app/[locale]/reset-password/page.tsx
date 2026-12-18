import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { getAuthContext } from "@/lib/server/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "resetPassword" });
  return { title: t("requestTitle"), robots: { index: false, follow: false } };
}

// With a session (after following a reset or invitation link, or when
// signed in) this sets a new password; without one it sends a reset link.
export default async function ResetPasswordPage() {
  const auth = isSupabaseConfigured ? await getAuthContext() : null;
  return <ResetPasswordForm signedInEmail={auth ? auth.user.email : undefined} />;
}
