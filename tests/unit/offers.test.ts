import { describe, expect, it } from "vitest";
import { clinicToday, localizeOffer, monthRange, offerImageUrl, offerStatus, splitOffers, type OfferRow } from "@/lib/offers";

const base: OfferRow = {
  id: "1",
  kind: "offer",
  title_sv: "Svensk rubrik",
  title_en: "English title",
  body_sv: "Svensk text",
  body_en: "",
  terms_sv: null,
  terms_en: null,
  badge_sv: "-20 %",
  badge_en: null,
  service_id: null,
  image_path: null,
  starts_on: "2030-01-01",
  ends_on: "2030-01-31",
  members_only: false,
  published: true,
  created_at: "",
  updated_at: "",
};

describe("clinicToday", () => {
  it("uses Swedish time, not UTC", () => {
    // 23:30 UTC on 31 Dec is already 1 Jan in Sweden (UTC+1).
    expect(clinicToday(new Date("2029-12-31T23:30:00Z"))).toBe("2030-01-01");
    expect(clinicToday(new Date("2030-06-30T21:59:00Z"))).toBe("2030-06-30");
    expect(clinicToday(new Date("2030-06-30T22:01:00Z"))).toBe("2030-07-01");
  });
});

describe("offerStatus", () => {
  it.each([
    [{ published: false }, "2030-01-15", "draft"],
    [{}, "2029-12-31", "scheduled"],
    [{}, "2030-01-01", "active"],
    [{}, "2030-01-31", "active"],
    [{}, "2030-02-01", "ended"],
  ] as const)("%o on %s is %s", (patch, today, expected) => {
    expect(offerStatus({ ...base, ...patch }, today)).toBe(expected);
  });
});

describe("localizeOffer", () => {
  it("picks the visitor's language and falls back to Swedish when English is empty", () => {
    const en = localizeOffer(base, "en", "https://x.supabase.co");
    expect(en.title).toBe("English title");
    expect(en.body).toBe("Svensk text");
    expect(en.badge).toBe("-20 %");
    const sv = localizeOffer(base, "sv", "https://x.supabase.co");
    expect(sv.title).toBe("Svensk rubrik");
  });
});

describe("offerImageUrl", () => {
  it("builds a public storage URL and encodes the path", () => {
    expect(offerImageUrl("https://x.supabase.co/", "abc/def 1.jpg")).toBe(
      "https://x.supabase.co/storage/v1/object/public/offer-images/abc/def%201.jpg"
    );
    expect(offerImageUrl("https://x.supabase.co", null)).toBeNull();
    expect(offerImageUrl(undefined, "a.jpg")).toBeNull();
  });
});

describe("splitOffers", () => {
  it("puts the most recently started deal first and sorts other offers by end date", () => {
    const older = { ...base, id: "d1", kind: "monthly_deal" as const, starts_on: "2030-01-01" };
    const newer = { ...base, id: "d2", kind: "monthly_deal" as const, starts_on: "2030-01-10" };
    const late = { ...base, id: "o1", ends_on: "2030-03-01" };
    const soon = { ...base, id: "o2", ends_on: "2030-01-20" };
    const { deal, others } = splitOffers([late, older, soon, newer]);
    expect(deal?.id).toBe("d2");
    expect(others.map((o) => o.id)).toEqual(["d1", "o2", "o1"]);
  });

  it("returns no deal when there is none", () => {
    expect(splitOffers([base]).deal).toBeNull();
  });
});

describe("monthRange", () => {
  it.each([
    ["2030-02-14", "2030-02-01", "2030-02-28"],
    ["2028-02-01", "2028-02-01", "2028-02-29"],
    ["2030-12-31", "2030-12-01", "2030-12-31"],
  ])("%s → %s to %s", (today, start, end) => {
    expect(monthRange(today)).toEqual({ starts_on: start, ends_on: end });
  });
});
