import { describe, expect, it } from "vitest";
import { AUDIT_ACTIONS, sanitizeDetails } from "@/lib/audit";
import { IDLE_LOGOUT_MS, IDLE_WARN_MS, idleState, parseStoredActivity, secondsLeft } from "@/lib/staff-idle";

describe("sanitizeDetails", () => {
  it("keeps short scalar values", () => {
    expect(sanitizeDetails({ status: "new", price: 450, active: true, old: null })).toEqual({
      status: "new",
      price: 450,
      active: true,
      old: null,
    });
  });

  it("drops objects, arrays, functions and odd keys", () => {
    expect(
      sanitizeDetails({ nested: { a: 1 }, list: [1], fn: () => 1, "bad key": "x", "a-b": "y", nan: Number.NaN }),
    ).toEqual({});
  });

  it("truncates long strings and caps the number of keys", () => {
    const out = sanitizeDetails({ title: "x".repeat(500) });
    expect(out.title).toHaveLength(160);
    const many = Object.fromEntries(Array.from({ length: 26 }, (_, i) => [`key_${String.fromCharCode(97 + i)}`, i]));
    expect(Object.keys(sanitizeDetails(many)).length).toBeLessThanOrEqual(12);
  });

  it("returns an empty object for undefined", () => {
    expect(sanitizeDetails(undefined)).toEqual({});
  });

  it("only lists actions that match the database check", () => {
    for (const a of AUDIT_ACTIONS) expect(a).toMatch(/^[a-z_]+\.[a-z_]+$/);
  });
});

describe("staff idle timer", () => {
  const start = 1_000_000;

  it("warns after 25 minutes and expires after 30", () => {
    expect(IDLE_WARN_MS).toBe(25 * 60_000);
    expect(IDLE_LOGOUT_MS).toBe(30 * 60_000);
    expect(idleState(start, start + IDLE_WARN_MS - 1)).toBe("active");
    expect(idleState(start, start + IDLE_WARN_MS)).toBe("warning");
    expect(idleState(start, start + IDLE_LOGOUT_MS)).toBe("expired");
  });

  it("counts down the seconds left and never goes negative", () => {
    expect(secondsLeft(start, start + IDLE_WARN_MS)).toBe(300);
    expect(secondsLeft(start, start + IDLE_LOGOUT_MS - 1500)).toBe(2);
    expect(secondsLeft(start, start + IDLE_LOGOUT_MS + 10_000)).toBe(0);
  });

  it("only trusts stored times that are numbers in the past", () => {
    expect(parseStoredActivity(null, start)).toBeNull();
    expect(parseStoredActivity("abc", start)).toBeNull();
    expect(parseStoredActivity("-5", start)).toBeNull();
    expect(parseStoredActivity(String(start + 1), start)).toBeNull();
    expect(parseStoredActivity(String(start - 1), start)).toBe(start - 1);
  });
});
