import type { Role } from "@/lib/supabase/types";

// Role helpers shared by server code, the proxy and UI. Staff powers also
// require an MFA-verified session (aal2); see supabase/add-roles-and-mfa.sql.

export function isStaffRole(role: Role | null | undefined): boolean {
  return role === "staff" || role === "admin";
}

export function isAdminRole(role: Role | null | undefined): boolean {
  return role === "admin";
}

export function toRole(value: unknown): Role {
  return value === "staff" || value === "admin" ? value : "client";
}
