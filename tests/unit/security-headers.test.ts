import { describe, expect, it } from "vitest";
import { buildContentSecurityPolicy, buildSecurityHeaders } from "@/lib/security-headers";

const directive = (csp: string, name: string) =>
  csp
    .split("; ")
    .find((d) => d.startsWith(`${name} `) || d === name)
    ?.split(" ")
    .slice(1) ?? null;

describe("buildContentSecurityPolicy", () => {
  const csp = buildContentSecurityPolicy({
    supabaseUrl: "https://abcd.supabase.co",
    provetBookingUrl: "https://provetcloud.com/1234/onlinebooking/",
    isDev: false,
  });

  it("blocks framing, plugins and foreign form targets", () => {
    expect(directive(csp, "frame-ancestors")).toEqual(["'none'"]);
    expect(directive(csp, "object-src")).toEqual(["'none'"]);
    expect(directive(csp, "form-action")).toEqual(["'self'"]);
    expect(directive(csp, "base-uri")).toEqual(["'self'"]);
  });

  it("allows Supabase only for API calls and images", () => {
    expect(directive(csp, "connect-src")).toEqual(["'self'", "https://abcd.supabase.co", "wss://abcd.supabase.co"]);
    expect(directive(csp, "img-src")).toContain("https://abcd.supabase.co");
    expect(directive(csp, "script-src")).not.toContain("https://abcd.supabase.co");
  });

  it("allows framing only Provet's origin (not its full booking path)", () => {
    expect(directive(csp, "frame-src")).toEqual(["https://provetcloud.com"]);
  });

  it("loads no third-party scripts (the social embeds were replaced by links)", () => {
    expect((directive(csp, "script-src") ?? []).filter((v) => v.startsWith("http"))).toEqual([]);
  });

  it("never uses wildcards or eval in production", () => {
    expect(csp).not.toMatch(/\*/);
    expect(csp).not.toContain("unsafe-eval");
  });

  it("allows eval only in development", () => {
    const dev = buildContentSecurityPolicy({ isDev: true });
    expect(directive(dev, "script-src")).toContain("'unsafe-eval'");
  });

  it("drops Supabase origins when not configured, and ignores malformed URLs", () => {
    const none = buildContentSecurityPolicy({ isDev: false });
    expect(directive(none, "connect-src")).toEqual(["'self'"]);
    const bad = buildContentSecurityPolicy({ supabaseUrl: "not a url", isDev: false });
    expect(directive(bad, "connect-src")).toEqual(["'self'"]);
  });
});

describe("buildSecurityHeaders", () => {
  it("sets the full header set", () => {
    const keys = buildSecurityHeaders({ isDev: false }).map((h) => h.key);
    expect(keys).toEqual([
      "Content-Security-Policy",
      "Strict-Transport-Security",
      "X-Content-Type-Options",
      "X-Frame-Options",
      "Referrer-Policy",
      "Permissions-Policy",
      "Cross-Origin-Opener-Policy",
    ]);
  });
});
