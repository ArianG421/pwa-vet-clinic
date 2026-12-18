import { AccountSettings } from "@/components/portal/account-settings";
import { isStaffRole } from "@/lib/auth/roles";
import { getAuthContext } from "@/lib/server/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default async function AccountPage() {
  const auth = isSupabaseConfigured ? await getAuthContext() : null;
  return <AccountSettings email={auth?.user.email ?? null} isStaff={isStaffRole(auth?.role)} />;
}
