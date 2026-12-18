import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/supabase/types";

// Who is calling, checked on the server for every request. The Supabase
// client is the user's own (cookie session), so RLS still applies as a
// second line of defence behind the checks in each server action.

export type AuthContext = {
  supabase: SupabaseClient;
  user: User;
  role: Role;
};

export class AuthError extends Error {
  constructor(public readonly kind: "unauthenticated" | "forbidden") {
    super(kind);
  }
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const supabase = await createClient();
  // getUser() validates the session with Supabase Auth; getSession() would
  // trust the cookie without checking it.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  const role: Role = profile?.role === "staff" ? "staff" : "client";
  return { supabase, user, role };
}

export async function requireUser(): Promise<AuthContext> {
  const ctx = await getAuthContext();
  if (!ctx) throw new AuthError("unauthenticated");
  return ctx;
}

export async function requireStaff(): Promise<AuthContext> {
  const ctx = await requireUser();
  if (ctx.role !== "staff") throw new AuthError("forbidden");
  return ctx;
}
