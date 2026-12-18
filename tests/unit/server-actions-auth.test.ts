import { beforeEach, describe, expect, it, vi } from "vitest";

// Every exported server action is a public POST endpoint. These tests call
// each one without a valid session (or as a customer, for CRM actions) and
// require the auth guard's error back. They iterate over the modules'
// exports, so a new action added without a guard fails here.

vi.mock("server-only", () => ({}));
vi.mock("@/lib/data/assistant-index", () => ({ invalidateAssistantIndex: vi.fn() }));

const authState = vi.hoisted(() => ({ mode: "signed-out" as "signed-out" | "customer" }));

vi.mock("@/lib/server/auth", async () => {
  class AuthError extends Error {
    constructor(public readonly kind: "unauthenticated" | "forbidden") {
      super(kind);
    }
  }
  const customerCtx = () => ({ supabase: null, user: { id: "00000000-0000-0000-0000-00000000000a" }, role: "client" });
  return {
    AuthError,
    requireUser: vi.fn(async () => {
      if (authState.mode === "signed-out") throw new AuthError("unauthenticated");
      return customerCtx();
    }),
    requireStaff: vi.fn(async () => {
      if (authState.mode === "signed-out") throw new AuthError("unauthenticated");
      throw new AuthError("forbidden");
    }),
  };
});

const portal = await import("@/lib/server/actions/portal");
const crm = await import("@/lib/server/actions/crm");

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

it("finds the actions it is meant to check", () => {
  expect(actions(portal).length).toBeGreaterThanOrEqual(13);
  expect(actions(crm).length).toBeGreaterThanOrEqual(7);
});
