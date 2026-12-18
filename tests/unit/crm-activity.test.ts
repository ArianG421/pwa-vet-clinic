import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computeCustomerActivity, INACTIVE_AFTER_DAYS } from "@/lib/crm-activity";
import type { Profile } from "@/lib/supabase/types";

const NOW = new Date("2026-12-18T12:00:00Z");
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000).toISOString();
const profile = (id: string) => ({ id }) as Profile;

describe("computeCustomerActivity", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());

  it("counts a customer with a recent appointment as active", () => {
    const [result] = computeCustomerActivity([profile("a")], [{ owner_id: "a", requested_at: daysAgo(10) }], []);
    expect(result.active).toBe(true);
    expect(result.lastAppointmentAt).toBe(daysAgo(10));
  });

  it("counts a customer whose last appointment is past the cutoff as inactive", () => {
    const [result] = computeCustomerActivity(
      [profile("a")],
      [{ owner_id: "a", requested_at: daysAgo(INACTIVE_AFTER_DAYS + 1) }],
      []
    );
    expect(result.active).toBe(false);
  });

  it("uses the most recent appointment regardless of input order", () => {
    const [result] = computeCustomerActivity(
      [profile("a")],
      [
        { owner_id: "a", requested_at: daysAgo(200) },
        { owner_id: "a", requested_at: daysAgo(5) },
        { owner_id: "a", requested_at: daysAgo(100) },
      ],
      []
    );
    expect(result.lastAppointmentAt).toBe(daysAgo(5));
    expect(result.active).toBe(true);
  });

  it("counts an active subscription as active, but not a cancelled one", () => {
    const results = computeCustomerActivity(
      [profile("a"), profile("b")],
      [],
      [
        { owner_id: "a", status: "active" },
        { owner_id: "b", status: "cancelled" },
      ]
    );
    expect(results.map((r) => r.active)).toEqual([true, false]);
  });

  it("does not mix up customers", () => {
    const results = computeCustomerActivity(
      [profile("a"), profile("b")],
      [{ owner_id: "b", requested_at: daysAgo(1) }],
      []
    );
    expect(results.map((r) => [r.profile.id, r.active])).toEqual([
      ["a", false],
      ["b", true],
    ]);
  });
});
