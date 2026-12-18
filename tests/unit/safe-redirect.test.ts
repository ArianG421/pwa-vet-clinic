import { describe, expect, it } from "vitest";
import { localizePath } from "@/lib/i18n/localize-path";
import { safeRedirectPath } from "@/lib/safe-redirect";

describe("safeRedirectPath", () => {
  it.each(["/portal", "/crm/team", "/portal/pets?x=1", "/"])("keeps the same-site path %s", (path) => {
    expect(safeRedirectPath(path)).toBe(path);
  });

  it.each([
    "//evil.example",
    "/\\evil.example",
    "https://evil.example/portal",
    "javascript:alert(1)",
    "evil.example",
    "@evil.example",
    "/portal\u0000",
    "",
    null,
    undefined,
    42,
    "/" + "a".repeat(600),
  ])("rejects %s", (value) => {
    expect(safeRedirectPath(value)).toBe("/portal");
  });

  it("accepts an absolute URL on the same origin, reduced to its path", () => {
    expect(safeRedirectPath("https://site.example/portal?a=1", "/x", "https://site.example")).toBe("/portal?a=1");
    expect(safeRedirectPath("https://evil.example/portal", "/x", "https://site.example")).toBe("/x");
  });
});

describe("localizePath", () => {
  it("leaves English paths alone and prefixes Swedish ones once", () => {
    expect(localizePath("/portal", "en")).toBe("/portal");
    expect(localizePath("/portal", "sv")).toBe("/sv/portal");
    expect(localizePath("/", "sv")).toBe("/sv");
    expect(localizePath("/sv/portal", "sv")).toBe("/sv/portal");
    expect(localizePath("/mfa?redirect=/crm", "sv")).toBe("/sv/mfa?redirect=/crm");
  });
});

describe("exactLikePattern", () => {
  it("escapes LIKE wildcards so only the exact address matches", async () => {
    const { exactLikePattern } = await import("@/lib/like-escape");
    expect(exactLikePattern("a_b%c@x.se")).toBe("a\\_b\\%c@x.se");
    expect(exactLikePattern("back\\slash@x.se")).toBe("back\\\\slash@x.se");
    expect(exactLikePattern("plain@x.se")).toBe("plain@x.se");
  });
});
