"use server";

// Note history per customer and pet in the CRM (plan step 8). Staff only;
// RLS on public.crm_notes enforces the same rules: notes are never edited,
// the author or an admin may delete one, and the author is set from the
// session in the database. Notes are not a medical record.

import { z } from "zod";
import { requireStaff } from "@/lib/server/auth";
import { logAudit } from "@/lib/server/audit";
import { must, runAction, UserFacingError, type ActionResult } from "@/lib/server/action-result";

const id = z.string().uuid();

export type CrmNote = {
  id: string;
  petId: string | null;
  note: string;
  createdAt: string;
  authorName: string | null;
  canDelete: boolean;
};

type NoteRow = {
  id: string;
  pet_id: string | null;
  note: string;
  created_at: string;
  staff_id: string | null;
  author: { full_name: string | null; email: string | null } | null;
};

export async function getCustomerNotes(ownerId: string): Promise<ActionResult<CrmNote[]>> {
  return runAction("getCustomerNotes", async () => {
    const { supabase, user, role } = await requireStaff();
    const rows = must(
      "getCustomerNotes",
      await supabase
        .from("crm_notes")
        .select("id, pet_id, note, created_at, staff_id, author:profiles!crm_notes_staff_id_fkey(full_name, email)")
        .eq("owner_id", id.parse(ownerId))
        .order("created_at", { ascending: false })
        .limit(200)
    ) as unknown as NoteRow[];
    return rows.map((r) => ({
      id: r.id,
      petId: r.pet_id,
      note: r.note,
      createdAt: r.created_at,
      authorName: r.author?.full_name || r.author?.email || null,
      canDelete: r.staff_id === user.id || role === "admin",
    }));
  });
}

const noteInput = z.object({
  ownerId: id,
  petId: z.union([id, z.literal(""), z.null()]).transform((v) => v || null),
  note: z.string().trim().min(1).max(4000),
});

export async function addCustomerNote(input: z.input<typeof noteInput>): Promise<ActionResult<null>> {
  return runAction("addCustomerNote", async () => {
    const ctx = await requireStaff();
    const values = noteInput.parse(input);
    const { data, error } = await ctx.supabase
      .from("crm_notes")
      .insert({ owner_id: values.ownerId, pet_id: values.petId, note: values.note, staff_id: ctx.user.id })
      .select("id")
      .single();
    if ((error as { code?: string } | null)?.code === "23514") throw new UserFacingError("The pet does not belong to this customer.");
    const row = must("addCustomerNote", { data, error }) as { id: string };
    // The note text itself is never written to the audit log.
    await logAudit(ctx, "note.add", { type: "note", id: row.id }, { customer: values.ownerId, pet: values.petId });
    return null;
  });
}

export async function deleteCustomerNote(noteId: string): Promise<ActionResult<null>> {
  return runAction("deleteCustomerNote", async () => {
    const ctx = await requireStaff();
    const target = id.parse(noteId);
    const deleted = must(
      "deleteCustomerNote",
      await ctx.supabase.from("crm_notes").delete().eq("id", target).select("id, owner_id")
    ) as { id: string; owner_id: string }[];
    // RLS silently deletes nothing when the caller isn't the author or an admin.
    if (deleted.length === 0) throw new UserFacingError("You can only delete your own notes.");
    await logAudit(ctx, "note.delete", { type: "note", id: target }, { customer: deleted[0].owner_id });
    return null;
  });
}
