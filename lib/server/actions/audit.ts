"use server";

// The audit log page in the CRM. Admins only (requireAdmin, and RLS on
// public.audit_log allows only MFA-verified admins to read).

import { z } from "zod";
import { requireAdmin } from "@/lib/server/auth";
import { must, runAction, type ActionResult } from "@/lib/server/action-result";
import { AUDIT_ACTIONS, type AuditEntry } from "@/lib/audit";

const PAGE_SIZE = 50;

const filterInput = z.object({
  action: z.union([z.enum(AUDIT_ACTIONS), z.literal("")]).default(""),
  actorId: z.union([z.string().uuid(), z.literal("")]).default(""),
  targetId: z.union([z.string().uuid(), z.literal("")]).default(""),
  // Cursor: the id of the last entry already shown.
  before: z.number().int().positive().nullable().default(null),
});

export type AuditFilter = z.input<typeof filterInput>;
export type AuditPage = {
  entries: AuditEntry[];
  hasMore: boolean;
  actors: { id: string; name: string }[];
  targetNames: Record<string, string>;
};

export async function getAuditLog(filter: AuditFilter): Promise<ActionResult<AuditPage>> {
  return runAction("getAuditLog", async () => {
    const { supabase } = await requireAdmin();
    const f = filterInput.parse(filter);
    let query = supabase.from("audit_log").select("*").order("id", { ascending: false }).limit(PAGE_SIZE + 1);
    if (f.action) query = query.eq("action", f.action);
    if (f.actorId) query = query.eq("actor_id", f.actorId);
    if (f.targetId) query = query.eq("target_id", f.targetId);
    if (f.before) query = query.lt("id", f.before);
    const rows = must("getAuditLog", await query) as AuditEntry[];

    // Names for the people involved: staff (actors) and customers (targets).
    const targetIds = [
      ...new Set(rows.filter((r) => r.target_type === "profile" && r.target_id).map((r) => r.target_id as string)),
    ];
    const [staff, targets] = await Promise.all([
      supabase.from("profiles").select("id, full_name, email").in("role", ["staff", "admin"]),
      targetIds.length
        ? supabase.from("profiles").select("id, full_name, email").in("id", targetIds)
        : Promise.resolve({ data: [], error: null }),
    ]);
    const label = (p: { full_name: string | null; email: string | null }) => p.full_name || p.email || "—";
    const staffRows = must("getAuditLog", staff) as { id: string; full_name: string | null; email: string | null }[];
    const targetRows = must("getAuditLog", targets) as { id: string; full_name: string | null; email: string | null }[];

    return {
      entries: rows.slice(0, PAGE_SIZE),
      hasMore: rows.length > PAGE_SIZE,
      actors: staffRows.map((p) => ({ id: p.id, name: label(p) })).sort((a, b) => a.name.localeCompare(b.name, "sv")),
      targetNames: Object.fromEntries(targetRows.map((p) => [p.id, label(p)])),
    };
  });
}
