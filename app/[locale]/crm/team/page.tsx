import { redirect } from "@/lib/i18n/navigation";
import { TeamManager } from "@/components/crm/team-manager";
import { isAdminRole } from "@/lib/auth/roles";
import { getAuthContext } from "@/lib/server/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

// Admin only. The CRM layout has already checked staff role and MFA; every
// action behind this page checks the admin role again.
export default async function CrmTeamPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (isSupabaseConfigured) {
    const auth = await getAuthContext();
    if (!isAdminRole(auth?.role)) redirect({ href: "/crm", locale });
  }
  return <TeamManager />;
}
