import { beforeEach, describe, expect, it, vi } from "vitest";

// The real guards in lib/server/auth.ts, with a fake Supabase client:
// role, MFA level (aal) and disabled state decide who gets through.

vi.mock("server-only", () => ({}));

const state = vi.hoisted(() => ({
  claims: null as null | { sub: string; aal?: string; email?: string },
  profile: null as null | { role: string; disabled_at: string | null },
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({
    auth: { getClaims: async () => ({ data: state.claims ? { claims: state.claims } : null, error: null }) },
    from: () => ({
      select: () => ({ eq: () => ({ single: async () => ({ data: state.profile, error: null }) }) }),
    }),
  }),
}));

const { getAuthContext, requireAdmin, requireStaff, requireUser } = await import("@/lib/server/auth");

const ID = "00000000-0000-0000-0000-00000000000a";
function as(role: string, aal: "aal1" | "aal2", disabled = false) {
  state.claims = { sub: ID, aal, email: "x@example.com" };
  state.profile = { role, disabled_at: disabled ? "2026-01-01T00:00:00Z" : null };
}
const kind = (p: Promise<unknown>) => p.then(() => "ok", (e: { kind?: string }) => e.kind ?? "error");

describe("auth guards", () => {
  beforeEach(() => {
    state.claims = null;
    state.profile = null;
  });

  it("treats a missing or invalid session as signed out", async () => {
    expect(await getAuthContext()).toBeNull();
    expect(await kind(requireUser())).toBe("unauthenticated");
  });

  it("treats a disabled account as signed out", async () => {
    as("staff", "aal2", true);
    expect(await getAuthContext()).toBeNull();
    expect(await kind(requireStaff())).toBe("unauthenticated");
  });

  it("reads role and MFA level from the verified session", async () => {
    as("admin", "aal2");
    expect(await getAuthContext()).toMatchObject({ role: "admin", aal: "aal2", user: { id: ID } });
  });

  it("falls back to the customer role for unknown values", async () => {
    as("superuser", "aal2");
    expect((await getAuthContext())?.role).toBe("client");
  });

  it.each([
    ["client", "aal2", "forbidden", "forbidden"],
    ["staff", "aal1", "mfa_required", "mfa_required"],
    ["staff", "aal2", "ok", "forbidden"],
    ["admin", "aal1", "mfa_required", "mfa_required"],
    ["admin", "aal2", "ok", "ok"],
  ] as const)("%s at %s: requireStaff=%s, requireAdmin=%s", async (role, aal, staff, admin) => {
    as(role, aal);
    expect(await kind(requireStaff())).toBe(staff);
    expect(await kind(requireAdmin())).toBe(admin);
  });
});
