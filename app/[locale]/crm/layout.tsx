import { Info } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { redirect } from "@/lib/i18n/navigation";
import { CrmNav } from "@/components/crm/crm-nav";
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
      <CrmNav isAdmin={isAdminRole(auth?.role)} />
      <div className="flex flex-wrap items-center justify-between gap-2 bg-ink px-4 py-2 text-xs text-white/80 sm:px-6">
        <span className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5" />
          {t("staffTools")}
        </span>
        {user && (
          <span className="flex items-center gap-3">
            <span className="text-white/60">{user.email}</span>
            <SignOutButton />
          </span>
        )}
      </div>
      <main id="main-content" className="flex-1 bg-surface-muted">
        {children}
      </main>
    </>
  );
}
