import { Info, LayoutDashboard } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/lib/i18n/navigation";
import { PortalNav } from "@/components/portal/portal-nav";
import { SignOutButton } from "@/components/sign-out-button";
import { isStaffRole } from "@/lib/auth/roles";
import { getAuthContext } from "@/lib/server/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const auth = isSupabaseConfigured ? await getAuthContext() : null;
  const user = auth?.user ?? null;
  const role = auth?.role ?? null;

  const t = await getTranslations("portal.layout");

  return (
    <>
      <PortalNav />
      <div className="flex flex-wrap items-center justify-between gap-2 bg-accent-50 px-4 py-2 text-xs text-accent-700 sm:px-6">
        <span className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5" />
          {user ? t("liveDemo") : t("previewBuild")}
        </span>
        {user && (
          <span className="flex items-center gap-3">
            <span className="text-ink-muted">{user.email}</span>
            {role && (
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${
                  isStaffRole(role) ? "bg-ink text-white" : "bg-brand-100 text-brand-700"
                }`}
              >
                {role === "admin" ? t("roleAdmin") : role === "staff" ? t("roleStaff") : t("roleClient")}
              </span>
            )}
            {isStaffRole(role) && (
              <Link
                href="/crm"
                className="flex items-center gap-1.5 text-xs font-semibold text-brand-700 hover:text-brand-800"
              >
                <LayoutDashboard className="h-3.5 w-3.5" /> {t("openCrm")}
              </Link>
            )}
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
