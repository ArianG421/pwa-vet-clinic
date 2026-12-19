import { LayoutDashboard } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/lib/i18n/navigation";
import { AppFooter } from "@/components/app-footer";
import { IdleGuard } from "@/components/crm/idle-guard";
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
      {isStaffRole(role) && <IdleGuard />}
      <PortalNav />
      {user && (
        <div className="border-b border-black/5 bg-beige">
          <div className="site-container flex flex-wrap items-center justify-end gap-x-4 gap-y-2 py-2 text-sm">
            <span className="mr-auto text-ink-muted">{t("signedInAs", { email: user.email ?? "" })}</span>
            {isStaffRole(role) && (
              <>
                <span className="rounded-full bg-ink px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                  {role === "admin" ? t("roleAdmin") : t("roleStaff")}
                </span>
                <Link href="/crm" className="-my-1 flex items-center gap-1.5 py-1 font-heading font-semibold text-brand-700 hover:text-brand-800">
                  <LayoutDashboard className="h-4 w-4" aria-hidden /> {t("openCrm")}
                </Link>
              </>
            )}
            <SignOutButton />
          </div>
        </div>
      )}
      <main id="main-content" className="relative flex-1 bg-beige">
        {/* The clinic's line pattern, fading out under the page heading. */}
        <div aria-hidden className="bg-pattern pointer-events-none absolute inset-x-0 top-0 h-80 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="relative">{children}</div>
      </main>
      <AppFooter />
    </>
  );
}
