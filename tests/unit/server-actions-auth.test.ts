import { beforeEach, describe, expect, it, vi } from "vitest";

// Every exported server action is a public POST endpoint. These tests call
// each one without a valid session (or as a customer, for CRM actions) and
// require the auth guard's error back. They iterate over the modules'
// exports, so a new action added without a guard fails here.

vi.mock("server-only", () => ({}));
vi.mock("@/lib/data/assistant-index", () => ({ invalidateAssistantIndex: vi.fn() }));

type Mode = "signed-out" | "customer" | "staff-without-mfa" | "staff";
const authState = vi.hoisted(() => ({ mode: "signed-out" as Mode }));

vi.mock("@/lib/server/auth", async () => {
  class AuthError extends Error {
    constructor(public readonly kind: "unauthenticated" | "forbidden" | "mfa_required") {
      super(kind);
    }
  }
  const ctx = (role: string) => ({ supabase: null, user: { id: "00000000-0000-0000-0000-00000000000a" }, role });
  // Mirrors the real guards in lib/server/auth.ts (tested on their own in
  // auth-context.test.ts).
  const requireStaff = async () => {
    if (authState.mode === "signed-out") throw new AuthError("unauthenticated");
    if (authState.mode === "customer") throw new AuthError("forbidden");
    if (authState.mode === "staff-without-mfa") throw new AuthError("mfa_required");
    return ctx("staff");
  };
  return {
    AuthError,
    requireUser: vi.fn(async () => {
      if (authState.mode === "signed-out") throw new AuthError("unauthenticated");
      return ctx("client");
    }),
    requireStaff: vi.fn(requireStaff),
    requireAdmin: vi.fn(async () => {
      await requireStaff();
      throw new AuthError("forbidden"); // staff, not admin
    }),
  };
});

const portal = await import("@/lib/server/actions/portal");
const crm = await import("@/lib/server/actions/crm");
const team = await import("@/lib/server/actions/team");
const account = await import("@/lib/server/actions/account");

const UUID = "00000000-0000-0000-0000-000000000001";
// Plausible arguments so a missing guard can't hide behind input validation.
const sampleArgs: unknown[] = [UUID, UUID, "2030-01-01T10:00:00Z"];

const actions = (mod: Record<string, unknown>) =>
  Object.entries(mod).filter((entry): entry is [string, (...args: unknown[]) => Promise<{ error: string | null }>] =>
    typeof entry[1] === "function"
  );

describe("portal actions require a signed-in user", () => {
  beforeEach(() => {
    authState.mode = "signed-out";
  });

  it.each(actions(portal))("%s", async (_name, action) => {
    const result = await action(...sampleArgs);
    expect(result.error).toBe("You must be signed in.");
  });
});

describe("account actions require a signed-in user", () => {
  it.each(actions(account))("%s", async (_name, action) => {
    authState.mode = "signed-out";
    expect((await action({ email: "a@x.se", password: "x" })).error).toBe("You must be signed in.");
  });
});

describe("CRM actions require staff", () => {
  it.each(actions(crm))("%s rejects a signed-out caller", async (_name, action) => {
    authState.mode = "signed-out";
    expect((await action(...sampleArgs)).error).toBe("You must be signed in.");
  });

  it.each(actions(crm))("%s rejects a customer", async (_name, action) => {
    authState.mode = "customer";
    expect((await action(...sampleArgs)).error).toBe("You don't have access to this.");
  });
});

describe("CRM actions require MFA", () => {
  it.each(actions(crm))("%s rejects staff without a verified second factor", async (_name, action) => {
    authState.mode = "staff-without-mfa";
    expect((await action(...sampleArgs)).error).toBe("Verify with your authenticator app to continue.");
  });
});

describe("team actions require an admin", () => {
  const teamArgs: unknown[] = [{ userId: UUID, role: "staff", disabled: true, email: "a@x.se", fullName: "A" }];
  const cases: [Mode, string][] = [
    ["signed-out", "You must be signed in."],
    ["customer", "You don't have access to this."],
    ["staff-without-mfa", "Verify with your authenticator app to continue."],
    ["staff", "You don't have access to this."],
  ];
  for (const [mode, message] of cases) {
    it.each(actions(team))(`%s rejects ${mode}`, async (_name, action) => {
      authState.mode = mode;
      expect((await action(...teamArgs)).error).toBe(message);
    });
  }
});

it("finds the actions it is meant to check", () => {
  expect(actions(portal).length).toBeGreaterThanOrEqual(14);
  expect(actions(account).length).toBeGreaterThanOrEqual(3);
  expect(actions(crm).length).toBeGreaterThanOrEqual(7);
  expect(actions(team).length).toBeGreaterThanOrEqual(5);
});
