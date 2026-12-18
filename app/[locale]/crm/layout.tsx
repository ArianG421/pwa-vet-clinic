import { Info } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { redirect } from "@/lib/i18n/navigation";
import { AppFooter } from "@/components/app-footer";
import { CrmNav } from "@/components/crm/crm-nav";
import { IdleGuard } from "@/components/crm/idle-guard";
import { SignOutButton } from "@/components/sign-out-button";
import { isAdminRole, isStaffRole } from "@/lib/auth/roles";
import { getAuthContext } from "@/lib/server/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default async function CrmLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // proxy.ts already gates /crm (staff role + MFA) before this layout ever
  // renders; this is a defense-in-depth check, not the primary gate.
  const auth = isSupabaseConfigured ? await getAuthContext() : null;
  if (isSupabaseConfigured) {
    if (!auth) redirect({ href: { pathname: "/login", query: { redirect: "/crm" } }, locale });
    else if (!isStaffRole(auth.role)) redirect({ href: "/portal", locale });
    else if (auth.aal !== "aal2") redirect({ href: { pathname: "/mfa", query: { redirect: "/crm" } }, locale });
  }
  const user = auth?.user ?? null;

  const t = await getTranslations("crm.layout");

  return (
    <>
      {auth && <IdleGuard />}
      <CrmNav isAdmin={isAdminRole(auth?.role)} />
      <div className="bg-night text-white/75">
        <div className="site-container flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-4 w-4 text-brand-600" aria-hidden />
            {t("staffTools")}
          </span>
          {user && (
            <span className="flex items-center gap-4">
              <span className="text-white/60">{user.email}</span>
              <SignOutButton tone="dark" />
            </span>
          )}
        </div>
      </div>
      <main id="main-content" className="flex-1 bg-beige">
        {children}
      </main>
      <AppFooter />
    </>
  );
}
