import { beforeEach, describe, expect, it, vi } from "vitest";

// app/api/auth/route.ts replaces the sign-in Server Actions. It must keep
// their CSRF protection (same origin, JSON only) and pass input through to
// the same validated functions.

const calls = vi.hoisted(() => ({ signIn: [] as unknown[] }));
vi.mock("@/lib/server/actions/auth", () => ({
  signInWithPassword: vi.fn(async (input: unknown) => {
    calls.signIn.push(input);
    return { ok: true, data: { next: "/portal" } };
  }),
  verifyLoginCode: vi.fn(async () => ({ ok: false, code: "invalid_code" })),
  getMfaState: vi.fn(async () => ({ ok: false, code: "signed_out" })),
  startTotpEnrollment: vi.fn(async () => ({ ok: false, code: "signed_out" })),
  verifyTotp: vi.fn(async () => ({ ok: false, code: "invalid_code" })),
}));

import { POST } from "@/app/api/auth/route";

function req(body: unknown, headers: Record<string, string> = {}) {
  return new Request("https://klinik.example/api/auth", {
    method: "POST",
    headers: { host: "klinik.example", origin: "https://klinik.example", "content-type": "application/json", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/auth", () => {
  beforeEach(() => {
    calls.signIn.length = 0;
  });

  it("signs in through the existing validated function", async () => {
    const res = await POST(req({ op: "signIn", input: { email: "a@b.se", password: "x", redirect: "/portal" } }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, data: { next: "/portal" } });
    expect(calls.signIn).toEqual([{ email: "a@b.se", password: "x", redirect: "/portal" }]);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("refuses requests from another site", async () => {
    const res = await POST(req({ op: "signIn", input: { email: "a@b.se", password: "x" } }, { origin: "https://evil.example" }));
    expect(res.status).toBe(403);
    expect(calls.signIn).toHaveLength(0);
  });

  it("refuses requests without an Origin header", async () => {
    const r = req({ op: "mfaState" });
    const headers = new Headers(r.headers);
    headers.delete("origin");
    const res = await POST(new Request(r.url, { method: "POST", headers, body: JSON.stringify({ op: "mfaState" }) }));
    expect(res.status).toBe(403);
  });

  it("refuses form posts (not JSON)", async () => {
    const res = await POST(req("op=signIn", { "content-type": "application/x-www-form-urlencoded" }));
    expect(res.status).toBe(403);
  });

  it("rejects unknown operations and malformed bodies", async () => {
    expect((await POST(req({ op: "deleteEverything" }))).status).toBe(400);
    expect((await POST(req("{not json"))).status).toBe(400);
  });
});
