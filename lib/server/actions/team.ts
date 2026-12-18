"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { requireAdmin } from "@/lib/server/auth";
import { logAudit } from "@/lib/server/audit";
import { runAction, must, UserFacingError, type ActionResult } from "@/lib/server/action-result";
import { RATE_LIMITS, checkRateLimit } from "@/lib/server/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Role } from "@/lib/supabase/types";

// Staff account management, admin only (projektdokument/genomforandeplan.md
// §6). Every action re-checks the caller with requireAdmin(), which also
// requires an MFA-verified session. Writes use the server's admin client
// because they touch Supabase Auth (invites, bans, sessions) as well as
// profiles; the checks below are what keep them safe:
//   - nobody changes their own role or status (no self-lockout or
//     self-promotion),
//   - the last active admin can't be demoted or disabled.

export type TeamMember = {
  id: string;
  email: string | null;
  fullName: string | null;
  role: Role;
  disabled: boolean;
  mfaEnabled: boolean;
  isSelf: boolean;
};

const userId = z.string().uuid();
const teamRole = z.enum(["client", "staff", "admin"]);
const BAN_FOREVER = "876000h"; // 100 years: Supabase's way to say "banned".

async function activeAdminCount(admin: ReturnType<typeof createAdminClient>): Promise<number> {
  const { count } = await admin
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "admin")
    .is("disabled_at", null);
  return count ?? 0;
}

async function loadTarget(admin: ReturnType<typeof createAdminClient>, id: string) {
  return must(
    "team.loadTarget",
    await admin.from("profiles").select("id, role, disabled_at").eq("id", id).single()
  ) as { id: string; role: Role; disabled_at: string | null };
}

export async function getTeam(): Promise<ActionResult<TeamMember[]>> {
  return runAction("getTeam", async () => {
    const ctx = await requireAdmin();
    const { user } = ctx;
    const admin = createAdminClient();
    const rows = must(
      "getTeam",
      await admin
        .from("profiles")
        .select("id, email, full_name, role, disabled_at")
        .in("role", ["staff", "admin"])
        .order("role", { ascending: true })
        .order("full_name", { ascending: true })
    ) as { id: string; email: string | null; full_name: string | null; role: Role; disabled_at: string | null }[];

    // MFA status per member, so admins can see who hasn't set it up yet.
    const members = await Promise.all(
      rows.map(async (row) => {
        const { data } = await admin.auth.admin.mfa.listFactors({ userId: row.id });
        const mfaEnabled = (data?.factors ?? []).some((f) => f.factor_type === "totp" && f.status === "verified");
        return {
          id: row.id,
          email: row.email,
          fullName: row.full_name,
          role: row.role,
          disabled: row.disabled_at !== null,
          mfaEnabled,
          isSelf: row.id === user.id,
        };
      })
    );
    return members;
  });
}

// Invites a new staff member by e-mail, or gives an existing customer
// account the role. The invite link lets them choose a password; MFA setup
// is required at their first sign-in.
export async function inviteTeamMember(input: {
  email: string;
  fullName: string;
  role: "staff" | "admin";
}): Promise<ActionResult<{ invited: boolean }>> {
  return runAction("inviteTeamMember", async () => {
    const ctx = await requireAdmin();
    const { user } = ctx;
    const parsed = z
      .object({
        email: z.string().trim().toLowerCase().email().max(254),
        fullName: z.string().trim().min(1).max(200),
        role: z.enum(["staff", "admin"]),
      })
      .parse(input);

    const rate = await checkRateLimit("team-invite", user.id, RATE_LIMITS.teamInvitePerAdmin);
    if (!rate.allowed) throw new UserFacingError("Too many invitations. Please try again later.");

    const admin = createAdminClient();
    const { data: existing } = await admin.from("profiles").select("id").eq("email", parsed.email).maybeSingle();

    let targetId = existing?.id as string | undefined;
    let invited = false;
    if (!targetId) {
      const h = await headers();
      const origin = h.get("origin") ?? `https://${h.get("host")}`;
      const { data, error } = await admin.auth.admin.inviteUserByEmail(parsed.email, {
        data: { full_name: parsed.fullName },
        redirectTo: `${origin}/auth/confirm?next=${encodeURIComponent("/reset-password")}`,
      });
      if (error || !data.user) {
        console.error("[action:inviteTeamMember] invite failed", error?.code ?? error?.status);
        throw new UserFacingError("The invitation could not be sent. Check the address and try again.");
      }
      targetId = data.user.id;
      invited = true;
    }

    if (targetId === user.id) throw new UserFacingError("You can't change your own role.");
    must(
      "inviteTeamMember.setRole",
      await admin.from("profiles").update({ role: parsed.role, disabled_at: null }).eq("id", targetId)
    );
    await logAudit(ctx, "team.invite", { type: "profile", id: targetId }, { role: parsed.role, new_account: invited });
    return { invited };
  });
}

export async function setTeamRole(input: { userId: string; role: Role }): Promise<ActionResult<null>> {
  return runAction("setTeamRole", async () => {
    const ctx = await requireAdmin();
    const { user } = ctx;
    const parsed = z.object({ userId, role: teamRole }).parse(input);
    if (parsed.userId === user.id) throw new UserFacingError("You can't change your own role.");

    const admin = createAdminClient();
    const target = await loadTarget(admin, parsed.userId);
    if (target.role === "admin" && parsed.role !== "admin" && !target.disabled_at && (await activeAdminCount(admin)) <= 1) {
      throw new UserFacingError("There must always be at least one active admin.");
    }
    must("setTeamRole", await admin.from("profiles").update({ role: parsed.role }).eq("id", parsed.userId));
    // Losing staff powers takes effect at once: drop their sessions.
    if (parsed.role === "client" && target.role !== "client") {
      must("setTeamRole.revoke", await admin.rpc("revoke_user_sessions", { p_user_id: parsed.userId }));
    }
    await logAudit(ctx, "team.role", { type: "profile", id: parsed.userId }, { role_before: target.role, role_after: parsed.role });
    return null;
  });
}

// Disabling bans the account in Supabase Auth, revokes its sessions and
// marks the profile, so staff powers end immediately.
export async function setTeamMemberDisabled(input: { userId: string; disabled: boolean }): Promise<ActionResult<null>> {
  return runAction("setTeamMemberDisabled", async () => {
    const ctx = await requireAdmin();
    const { user } = ctx;
    const parsed = z.object({ userId, disabled: z.boolean() }).parse(input);
    if (parsed.userId === user.id) throw new UserFacingError("You can't disable your own account.");

    const admin = createAdminClient();
    const target = await loadTarget(admin, parsed.userId);
    if (parsed.disabled && target.role === "admin" && !target.disabled_at && (await activeAdminCount(admin)) <= 1) {
      throw new UserFacingError("There must always be at least one active admin.");
    }

    const { error: banError } = await admin.auth.admin.updateUserById(parsed.userId, {
      ban_duration: parsed.disabled ? BAN_FOREVER : "none",
    });
    if (banError) {
      console.error("[action:setTeamMemberDisabled] ban failed", banError.code ?? banError.status);
      throw new UserFacingError("The account could not be updated. Please try again.");
    }
    must(
      "setTeamMemberDisabled",
      await admin
        .from("profiles")
        .update({ disabled_at: parsed.disabled ? new Date().toISOString() : null })
        .eq("id", parsed.userId)
    );
    if (parsed.disabled) {
      must("setTeamMemberDisabled.revoke", await admin.rpc("revoke_user_sessions", { p_user_id: parsed.userId }));
    }
    await logAudit(ctx, parsed.disabled ? "team.disable" : "team.enable", { type: "profile", id: parsed.userId });
    return null;
  });
}

// For a staff member who lost their phone: removes their authenticator
// factors and signs them out. At the next sign-in they set up a new one.
export async function resetTeamMemberMfa(input: { userId: string }): Promise<ActionResult<null>> {
  return runAction("resetTeamMemberMfa", async () => {
    const ctx = await requireAdmin();
    const { user } = ctx;
    const parsed = z.object({ userId }).parse(input);
    if (parsed.userId === user.id) throw new UserFacingError("You can't reset your own two-step verification.");

    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.mfa.listFactors({ userId: parsed.userId });
    if (error) throw new UserFacingError("The account could not be updated. Please try again.");
    for (const factor of data.factors) {
      const { error: deleteError } = await admin.auth.admin.mfa.deleteFactor({ id: factor.id, userId: parsed.userId });
      if (deleteError) throw new UserFacingError("The account could not be updated. Please try again.");
    }
    must("resetTeamMemberMfa.revoke", await admin.rpc("revoke_user_sessions", { p_user_id: parsed.userId }));
    await logAudit(ctx, "team.reset_mfa", { type: "profile", id: parsed.userId });
    return null;
  });
}
