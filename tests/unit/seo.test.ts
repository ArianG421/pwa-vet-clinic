import { afterEach, describe, expect, it, vi } from "vitest";
import { absoluteUrl, clinicJsonLd, isIndexable, languageAlternates, localizedPath, siteUrl } from "@/lib/seo";

afterEach(() => vi.unstubAllEnvs());

describe("siteUrl", () => {
  it("prefers NEXT_PUBLIC_SITE_URL, then Vercel's production address", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://www.example.se/");
    expect(siteUrl()).toBe("https://www.example.se");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "demo.vercel.app");
    expect(siteUrl()).toBe("https://demo.vercel.app");
  });
});

describe("isIndexable", () => {
  it("is off unless SITE_INDEXABLE is exactly true", () => {
    vi.stubEnv("SITE_INDEXABLE", "");
    expect(isIndexable()).toBe(false);
    vi.stubEnv("SITE_INDEXABLE", "yes");
    expect(isIndexable()).toBe(false);
    vi.stubEnv("SITE_INDEXABLE", "true");
    expect(isIndexable()).toBe(true);
  });
});

describe("localized URLs", () => {
  it("leaves English unprefixed and prefixes Swedish", () => {
    expect(localizedPath("/", "en")).toBe("/");
    expect(localizedPath("/", "sv")).toBe("/sv");
    expect(localizedPath("/offers", "sv")).toBe("/sv/offers");
  });

  it("builds canonical and hreflang links", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://www.example.se");
    expect(absoluteUrl("/", "en")).toBe("https://www.example.se");
    const alt = languageAlternates("/faq", "sv");
    expect(alt?.canonical).toBe("https://www.example.se/sv/faq");
    expect(alt?.languages).toEqual({
      en: "https://www.example.se/faq",
      "sv-SE": "https://www.example.se/sv/faq",
      "x-default": "https://www.example.se/faq",
    });
  });
});

describe("clinicJsonLd", () => {
  it("describes the clinic with its real address and hours", () => {
    const data = clinicJsonLd("sv");
    expect(data["@type"]).toBe("VeterinaryCare");
    expect(data.address).toMatchObject({ streetAddress: "Kompanigatan 27", postalCode: "235 32", addressLocality: "Vellinge", addressCountry: "SE" });
    expect(data.telephone).toBe("+46406161260");
    expect(data.openingHoursSpecification[0]).toMatchObject({ opens: "08:00", closes: "17:00" });
  });
});
