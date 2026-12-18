import { describe, expect, it, vi } from "vitest";
import { ZodError } from "zod";
import { detectImageType } from "@/lib/server/images";
import { buildLeads } from "@/lib/crm-leads";
import type { ContactMessageRow, Profile } from "@/lib/supabase/types";

vi.mock("server-only", () => ({}));
const { DbError, must, runAction } = await import("@/lib/server/action-result");
const { AuthError } = await import("@/lib/server/auth");

describe("detectImageType", () => {
  const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]);

  it("recognises JPEG, PNG and WebP by content", () => {
    expect(detectImageType(bytes(0xff, 0xd8, 0xff, 0xe0))?.extension).toBe("jpg");
    expect(detectImageType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))?.extension).toBe("png");
    expect(
      detectImageType(bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50))?.extension
    ).toBe("webp");
  });

  it("rejects SVG, HTML, executables and empty files", () => {
    const text = (s: string) => new TextEncoder().encode(s);
    expect(detectImageType(text('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'))).toBeNull();
    expect(detectImageType(text("<!doctype html><script>"))).toBeNull();
    expect(detectImageType(bytes(0x4d, 0x5a))).toBeNull(); // Windows executable
    expect(detectImageType(new Uint8Array())).toBeNull();
  });
});

describe("runAction", () => {
  it("returns data on success", async () => {
    expect(await runAction("t", async () => 42)).toEqual({ data: 42, error: null });
  });

  it("maps auth, validation and database failures to generic messages", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const fail = (err: unknown) => runAction("t", async () => Promise.reject(err));

    expect((await fail(new AuthError("unauthenticated"))).error).toBe("You must be signed in.");
    expect((await fail(new AuthError("forbidden"))).error).toBe("You don't have access to this.");
    expect((await fail(new ZodError([]))).error).toMatch(/invalid/i);

    const db = await fail(new DbError("t", "23505"));
    expect(db.error).toBe("Something went wrong. Please try again.");
    // Logged by code only: no row contents or messages.
    expect(errorSpy).toHaveBeenLastCalledWith("[action:t] database error", "23505");
    errorSpy.mockRestore();
  });

  it("never leaks a raw database message", () => {
    expect(() =>
      must("t", { data: null, error: { code: "23514", message: 'Failing row contains (secret@example.se)' } })
    ).toThrow(DbError);
    try {
      must("t", { data: null, error: { code: "23514", message: "secret@example.se" } });
    } catch (err) {
      expect(String((err as Error).message)).not.toContain("secret");
    }
  });
});

describe("buildLeads", () => {
  const profile = (id: string, lead_status: Profile["lead_status"], created_at: string) =>
    ({ id, full_name: `Name ${id}`, email: `${id}@x.se`, lead_status, created_at }) as Profile;
  const message = (id: string, lead_status: ContactMessageRow["lead_status"], created_at: string) =>
    ({ id, name: `Msg ${id}`, email: `${id}@x.se`, message: "Hej", lead_status, created_at }) as ContactMessageRow;

  it("lists inactive customers and open inquiries, oldest first, skipping handled ones", () => {
    const leads = buildLeads(
      [profile("p1", "none", "2025-01-01T00:00:00Z"), profile("p2", "converted", "2024-01-01T00:00:00Z")],
      [],
      [],
      [message("m1", "contacted", "2024-06-01T00:00:00Z"), message("m2", "dismissed", "2023-01-01T00:00:00Z")]
    );
    expect(leads.map((l) => [l.source, l.id])).toEqual([
      ["inquiry", "m1"],
      ["customer", "p1"],
    ]);
  });
});
