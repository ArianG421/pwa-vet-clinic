import "server-only";
import { sanitizeDetails, type AuditAction, type AuditTarget } from "@/lib/audit";
import { createAdminClient, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

type Actor = { user: { id: string; email: string | null } };

// Writes one audit entry with the server's admin client: signed-in users
// have no insert rights on public.audit_log, so entries can't be forged from
// the browser. Call it after the change has succeeded, with the context from
// requireStaff()/requireAdmin().
//
// A failed write is reported in the server log but does not undo or block
// the staff member's change (C59).
export async function logAudit(
  actor: Actor,
  action: AuditAction,
  target?: AuditTarget | null,
  details?: Record<string, unknown>
): Promise<void> {
  if (!isSupabaseAdminConfigured) {
    console.error("[audit] not written: SUPABASE_SECRET_KEY is missing", action);
    return;
  }
  try {
    const { error } = await createAdminClient()
      .from("audit_log")
      .insert({
        actor_id: actor.user.id,
        actor_email: actor.user.email,
        action,
        target_type: target?.type ?? null,
        target_id: target?.id ?? null,
        details: sanitizeDetails(details),
      });
    if (error) console.error("[audit] write failed", action, error.code);
  } catch (err) {
    console.error("[audit] write failed", action, err instanceof Error ? err.name : typeof err);
  }
}
