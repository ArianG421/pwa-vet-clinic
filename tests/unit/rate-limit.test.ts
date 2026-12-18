import { describe, expect, it, vi } from "vitest";

// rate-limit.ts is server-only; the guard package is a no-op outside Next.
vi.mock("server-only", () => ({}));

const { getClientIp, rateLimitKey, secondsUntilWindowEnds } = await import("@/lib/server/rate-limit");

describe("getClientIp", () => {
  it("uses the first X-Forwarded-For entry", () => {
    expect(getClientIp(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
  });

  it("falls back to X-Real-IP, then to a shared bucket", () => {
    expect(getClientIp(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(getClientIp(new Headers())).toBe("unknown");
  });
});

describe("rateLimitKey", () => {
  it("never contains the raw identifier", () => {
    const key = rateLimitKey("contact", "203.0.113.7", "secret");
    expect(key.startsWith("contact:")).toBe(true);
    expect(key).not.toContain("203.0.113.7");
  });

  it("is stable for the same input and differs across identifiers and secrets", () => {
    expect(rateLimitKey("c", "a", "s")).toBe(rateLimitKey("c", "a", "s"));
    expect(rateLimitKey("c", "a", "s")).not.toBe(rateLimitKey("c", "b", "s"));
    expect(rateLimitKey("c", "a", "s")).not.toBe(rateLimitKey("c", "a", "other"));
  });

  it("stays within the database's key length limit", () => {
    expect(rateLimitKey("assistant", "x".repeat(1000), "s").length).toBeLessThanOrEqual(200);
  });
});

describe("secondsUntilWindowEnds", () => {
  it("counts down to the next window boundary", () => {
    expect(secondsUntilWindowEnds(600, 0)).toBe(600);
    expect(secondsUntilWindowEnds(600, 599_000)).toBe(1);
    expect(secondsUntilWindowEnds(600, 600_000)).toBe(600);
  });
});
