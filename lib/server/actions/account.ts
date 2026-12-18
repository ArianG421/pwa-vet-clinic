"use server";

import { headers } from "next/headers";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { isStaffRole } from "@/lib/auth/roles";
import { exactLikePattern } from "@/lib/like-escape";
import { requireUser } from "@/lib/server/auth";
import { must, runAction, UserFacingError, type ActionResult } from "@/lib/server/action-result";
import { RATE_LIMITS, checkRateLimit } from "@/lib/server/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { supabasePublishableKey, supabaseUrl } from "@/lib/supabase/config";

// Account settings and GDPR self-service (implementation plan §5):
// download my data, change my e-mail, delete my account. Each action works
// only on the caller's own account.

const email = z.string().trim().toLowerCase().email().max(254);


// --- Download my data ---------------------------------------------------------

export type MyDataExport = {
  exportedAt: string;
  account: { id: string; email: string | null };
  profile: unknown;
  pets: unknown[];
  appointments: unknown[];
  loyaltyTransactions: unknown[];
  subscriptions: unknown[];
  contactMessages: unknown[];
  emailsFromClinic: unknown[];
};

export async function exportMyData(): Promise<ActionResult<MyDataExport>> {
  return runAction("exportMyData", async () => {
    const { supabase, user } = await requireUser();
    const [profile, pets, appointments, loyalty, subscriptions] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase.from("pets").select("*").eq("owner_id", user.id),
      supabase.from("appointments").select("*").eq("owner_id", user.id),
      supabase.from("loyalty_transactions").select("*").eq("owner_id", user.id),
      supabase.from("subscriptions").select("*").eq("owner_id", user.id),
    ]);

    // Messages they sent through the contact form and e-mails the clinic
    // sent them are staff-only tables, so they are read with the server key,
    // strictly limited to this person's own id and e-mail address.
    const admin = createAdminClient();
    const address = exactLikePattern(user.email?.toLowerCase() ?? "");
    const none = Promise.resolve({ data: [], error: null });
    const [messages, emailsById, emailsByAddress] = await Promise.all([
      address ? admin.from("contact_messages").select("name, email, message, created_at").ilike("email", address) : none,
      admin.from("crm_emails").select("id, to_email, subject, body, status, created_at").eq("profile_id", user.id),
      address
        ? admin.from("crm_emails").select("id, to_email, subject, body, status, created_at").ilike("to_email", address)
        : none,
    ]);
    const emailRows = [
      ...((must("exportMyData", emailsById) ?? []) as { id: string }[]),
      ...((must("exportMyData", emailsByAddress) ?? []) as { id: string }[]),
    ];
    const emails = [...new Map(emailRows.map((row) => [row.id, row])).values()];

    return {
      exportedAt: new Date().toISOString(),
      account: { id: user.id, email: user.email },
      profile: must("exportMyData", profile),
      pets: must("exportMyData", pets) ?? [],
      appointments: must("exportMyData", appointments) ?? [],
      loyaltyTransactions: must("exportMyData", loyalty) ?? [],
      subscriptions: must("exportMyData", subscriptions) ?? [],
      contactMessages: must("exportMyData", messages) ?? [],
      emailsFromClinic: emails,
    };
  });
}

// --- Change e-mail --------------------------------------------------------------

// Supabase sends a confirmation link to the new address (and, with secure
// e-mail change on, to the old one); the change happens only once confirmed.
export async function changeMyEmail(input: { email: string }): Promise<ActionResult<null>> {
  return runAction("changeMyEmail", async () => {
    const { supabase, user } = await requireUser();
    const parsed = z.object({ email }).parse(input);
    if (parsed.email === user.email?.toLowerCase()) throw new UserFacingError("That is already your e-mail address.");

    const rate = await checkRateLimit("email-change", user.id, RATE_LIMITS.resetPerAccount);
    if (!rate.allowed) throw new UserFacingError("Too many attempts. Please try again later.");

    const h = await headers();
    const origin = h.get("origin") ?? `https://${h.get("host")}`;
    const { error } = await supabase.auth.updateUser(
      { email: parsed.email },
      { emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent("/portal/account")}` }
    );
    if (error) {
      if (error.code === "email_exists") throw new UserFacingError("That e-mail address can't be used.");
      console.error("[action:changeMyEmail] failed", error.code ?? error.status);
      throw new UserFacingError("The e-mail address could not be changed. Please try again later.");
    }
    return null;
  });
}

// --- Delete my account --------------------------------------------------------------

// Permanently deletes a customer account and everything linked to it:
// profile, pets, appointments, points, subscriptions (database cascades),
// photos, contact-form messages and the clinic's e-mail log to them. The
// password is asked again so an unattended, signed-in device can't be used
// to delete someone's account. Staff and admin accounts are removed by an
// admin instead, so the clinic never loses its last admin by accident.
export async function deleteMyAccount(input: { password: string }): Promise<ActionResult<null>> {
  return runAction("deleteMyAccount", async () => {
    const { supabase, user, role } = await requireUser();
    if (isStaffRole(role)) {
      throw new UserFacingError("Staff accounts are removed by an admin.");
    }
    const parsed = z.object({ password: z.string().min(1).max(72) }).parse(input);
    if (!user.email) throw new UserFacingError("The account could not be deleted. Please contact the clinic.");

    const rate = await checkRateLimit("login-account", user.email.toLowerCase(), RATE_LIMITS.loginPerAccount);
    if (!rate.allowed) throw new UserFacingError("Too many attempts. Please try again later.");

    // Check the password with a throwaway client, so the visitor's own
    // session cookies are not touched.
    const verifier = createSupabaseClient(supabaseUrl!, supabasePublishableKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: check, error: checkError } = await verifier.auth.signInWithPassword({
      email: user.email,
      password: parsed.password,
    });
    if (checkError || check.user?.id !== user.id) throw new UserFacingError("The password is incorrect.");
    await verifier.auth.signOut();

    const admin = createAdminClient();
    for (const bucket of ["avatars", "pet-photos"] as const) {
      const { data: files } = await admin.storage.from(bucket).list(user.id, { limit: 1000 });
      const paths = (files ?? []).map((f) => `${user.id}/${f.name}`);
      if (paths.length > 0) await admin.storage.from(bucket).remove(paths);
    }
    const address = exactLikePattern(user.email.toLowerCase());
    must("deleteMyAccount.emails", await admin.from("crm_emails").delete().eq("profile_id", user.id));
    must("deleteMyAccount.emails", await admin.from("crm_emails").delete().ilike("to_email", address));
    must("deleteMyAccount.messages", await admin.from("contact_messages").delete().ilike("email", address));

    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) {
      console.error("[action:deleteMyAccount] delete failed", error.code ?? error.status);
      throw new UserFacingError("The account could not be deleted. Please contact the clinic.");
    }
    await supabase.auth.signOut();
    return null;
  });
}
