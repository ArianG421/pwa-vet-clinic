import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isAdminRole, isStaffRole, toRole } from "@/lib/auth/roles";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/supabase/types";

// Who is calling, checked on the server for every request. The Supabase
// client is the user's own (cookie session), so RLS still applies as a
// second line of defence behind the checks in each server action.

export type AssuranceLevel = "aal1" | "aal2";

export type AuthContext = {
  supabase: SupabaseClient;
  user: { id: string; email: string | null };
  role: Role;
  // aal2 = this session was verified with a second factor (MFA).
  aal: AssuranceLevel;
};

export class AuthError extends Error {
  constructor(public readonly kind: "unauthenticated" | "forbidden" | "mfa_required") {
    super(kind);
  }
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const supabase = await createClient();
  // getClaims() verifies the session token (with Supabase Auth or its
  // signing keys); getSession() would trust the cookie without checking it.
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, disabled_at")
    .eq("id", claims.sub)
    .single();

  // A disabled account is treated as signed out everywhere.
  if (profile?.disabled_at) return null;

  return {
    supabase,
    user: { id: claims.sub, email: typeof claims.email === "string" ? claims.email : null },
    role: toRole(profile?.role),
    aal: claims.aal === "aal2" ? "aal2" : "aal1",
  };
}

export async function requireUser(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) throw new AuthError("unauthenticated");
  return ctx;
}

// Staff and admins, with an MFA-verified session.
export async function requireStaff(): Promise<AuthContext> {
  const ctx = await requireUser();
  if (!isStaffRole(ctx.role)) throw new AuthError("forbidden");
  if (ctx.aal !== "aal2") throw new AuthError("mfa_required");
  return ctx;
}

export async function requireAdmin(): Promise<AuthContext> {
  const ctx = await requireStaff();
  if (!isAdminRole(ctx.role)) throw new AuthError("forbidden");
  return ctx;
}
