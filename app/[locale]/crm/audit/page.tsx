import { redirect } from "@/lib/i18n/navigation";
import { AuditLog } from "@/components/crm/audit-log";
import { isAdminRole } from "@/lib/auth/roles";
import { getAuthContext } from "@/lib/server/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

// Admin only. The CRM layout has already checked staff role and MFA; the
// action behind this page and RLS on audit_log check the admin role again.
export default async function CrmAuditPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (isSupabaseConfigured) {
    const auth = await getAuthContext();
    if (!isAdminRole(auth?.role)) redirect({ href: "/crm", locale });
  }
  return <AuditLog />;
}
