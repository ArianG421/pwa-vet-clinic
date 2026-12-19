import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.describe("public pages", () => {
  for (const path of ["/", "/sv", "/services", "/offers", "/sv/offers", "/about", "/team", "/faq", "/sv/visit", "/shop", "/sv/referral", "/sv/blog", "/contact", "/book", "/privacy", "/sv/cookies", "/terms"]) {
    test(`${path} renders`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible();
    });
  }

  test("the offers page shows an empty state and a sign-in prompt for visitors", async ({ page }) => {
    await page.goto("/sv/offers");
    await expect(page.getByText("Inga erbjudanden just nu")).toBeVisible();
    await expect(page.getByRole("link", { name: "Logga in" }).last()).toBeVisible();
  });

  test("the blog shows an empty state and unknown posts are not found", async ({ page }) => {
    await page.goto("/sv/blog");
    await expect(page.getByText("Inga inlägg ännu")).toBeVisible();
    const response = await page.goto("/blog/finns-inte");
    expect(response?.status()).toBe(404);
  });

  test("the old membership pages redirect to offers", async ({ request }) => {
    for (const [from, to] of [
      ["/pricing", "/offers"],
      ["/sv/pricing", "/sv/offers"],
      ["/portal/subscription", "/portal/offers"],
      ["/sv/portal/subscription", "/sv/portal/offers"],
    ]) {
      const response = await request.get(from, { maxRedirects: 0 });
      expect(response.status(), from).toBe(307);
      expect(new URL(response.headers()["location"], "http://x").pathname, from).toBe(to);
    }
  });

  test("navigation links to offers instead of membership", async ({ page }) => {
    await page.goto("/sv");
    await expect(page.locator('header a[href="/sv/offers"]').first()).toBeAttached();
    await expect(page.locator('a[href*="pricing"]')).toHaveCount(0);
  });

  test("has no horizontal scroll", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  // Regression: the desktop dropdown's click-outside handler closed the
  // mobile accordion on mousedown, so a tap on a sub-item never navigated.
  test("sub-items in the mobile menu can be tapped", async ({ page, isMobile }) => {
    test.skip(!isMobile, "mobile menu only");
    for (const [group, link, path] of [
      // Category pages read prices from Supabase, which is unreachable here,
      // so the test uses links to pages that render without it.
      ["Vi erbjuder", "Alla tjänster", "/sv/services"],
      ["Om oss", "Remiss", "/sv/referral"],
    ]) {
      await page.goto("/sv");
      await page.getByRole("button", { name: "Visa/dölj meny" }).tap();
      const menu = page.locator("#mobile-menu");
      await menu.getByRole("button", { name: group }).tap();
      await menu.getByRole("link", { name: link, exact: true }).tap();
      await expect(page).toHaveURL(path);
      await expect(menu).toBeHidden();
    }
  });

  // The page clips horizontal overflow, so the scroll check above cannot see
  // content cut off at the right edge; check the price list explicitly.
  test("service prices fit on a small phone", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto("/sv/services/orthopedics");
    const overflow = await page.locator("#pricing li").evaluateAll((items) =>
      items.flatMap((li) => [...li.querySelectorAll("*")].filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1).map((el) => el.textContent))
    );
    expect(overflow).toEqual([]);
  });
});

test.describe("private pages fail closed when signed out", () => {
  for (const path of ["/portal", "/portal/account", "/portal/offers", "/crm", "/crm/team", "/crm/offers", "/crm/blog", "/crm/audit", "/mfa", "/sv/portal", "/sv/crm"]) {
    test(`${path} redirects to login`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login\?redirect=/);
    });
  }

  test("private and account pages are marked noindex", async ({ request }) => {
    for (const path of ["/login", "/sv/login", "/register", "/reset-password", "/portal", "/crm", "/mfa", "/auth/confirm"]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.headers()["x-robots-tag"], path).toBe("noindex, nofollow");
    }
    const home = await request.get("/");
    expect(home.headers()["x-robots-tag"]).toBeUndefined();
  });
});

test.describe("account pages", () => {
  test("login explains an automatic sign-out after inactivity", async ({ page }) => {
    await page.goto("/sv/login?reason=idle");
    await expect(page.getByRole("status")).toContainText("inaktiv i 30 minuter");
    await page.goto("/sv/login");
    await expect(page.getByText("inaktiv i 30 minuter")).toHaveCount(0);
  });

  test("login asks for email and password and links to sign-up and reset", async ({ page }) => {
    await page.goto("/sv/login");
    await expect(page.getByLabel("E-post")).toBeVisible();
    await expect(page.getByLabel("Lösenord")).toHaveAttribute("type", "password");
    await expect(page.getByRole("link", { name: "Glömt lösenordet?" })).toHaveAttribute("href", "/sv/reset-password");
    await expect(page.getByRole("link", { name: "Skapa ett konto" })).toHaveAttribute("href", "/sv/register");
  });

  test("an expired link shows a clear message", async ({ page }) => {
    await page.goto("/login?error=link");
    await expect(page.getByRole("alert").filter({ hasText: "expired" })).toBeVisible();
  });

  test("register requires a password of at least 8 characters", async ({ page }) => {
    await page.goto("/register");
    await expect(page.getByLabel("Password")).toHaveAttribute("minlength", "8");
    await expect(page.locator("h1")).toHaveText("Create an account");
  });

  test("reset-password asks for an email when signed out", async ({ page }) => {
    await page.goto("/sv/reset-password");
    await expect(page.locator("h1")).toHaveText("Återställ lösenordet");
  });

  test("auth link without a valid token goes back to login", async ({ page }) => {
    await page.goto("/auth/confirm?token_hash=bogus&type=recovery&next=https://evil.example");
    await expect(page).toHaveURL(/\/login\?error=link$/);
  });

  test("an invitation link without valid tokens shows the link error", async ({ page }) => {
    await page.goto("/auth/confirm?next=/portal#access_token=bogus-token-value-123456&refresh_token=bogus&type=invite");
    await expect(page).toHaveURL(/\/auth\/complete\?next=%2Fportal$/);
    await expect(page.getByRole("alert").filter({ hasText: "expired" })).toBeVisible();
  });

  test("auth callback never redirects off-site", async ({ request }) => {
    const response = await request.get("/auth/callback?redirect=//evil.example", { maxRedirects: 0 });
    expect(response.headers()["location"]).not.toContain("evil.example");
  });
});

test.describe("security headers", () => {
  test("are sent on pages and API routes", async ({ request }) => {
    for (const path of ["/", "/api/contact"]) {
      const response = path === "/" ? await request.get(path) : await request.post(path, { data: {} });
      const headers = response.headers();
      expect(headers["content-security-policy"], path).toContain("frame-ancestors 'none'");
      expect(headers["strict-transport-security"], path).toContain("max-age=");
      expect(headers["x-content-type-options"], path).toBe("nosniff");
      expect(headers["x-frame-options"], path).toBe("DENY");
    }
  });

  test("blocks a script injected from an unknown origin", async ({ page }) => {
    const violations: string[] = [];
    page.on("console", (msg) => {
      if (/Content Security Policy/i.test(msg.text())) violations.push(msg.text());
    });
    await page.goto("/");
    const loaded = await page.evaluate(
      () =>
        new Promise<boolean>((resolve) => {
          const script = document.createElement("script");
          script.src = "https://evil.example/x.js";
          script.onload = () => resolve(true);
          script.onerror = () => resolve(false);
          document.body.appendChild(script);
        })
    );
    expect(loaded).toBe(false);
    expect(violations.some((v) => v.includes("evil.example"))).toBe(true);
  });

  for (const path of ["/", "/services", "/offers", "/about", "/contact", "/book", "/login", "/register", "/reset-password"]) {
    test(`${path} loads without CSP violations`, async ({ page }) => {
      const violations: string[] = [];
      page.on("console", (msg) => {
        if (/Content Security Policy/i.test(msg.text())) violations.push(msg.text());
      });
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      expect(violations).toEqual([]);
    });
  }
});

test.describe("contact API", () => {
  test("rejects invalid input", async ({ request }) => {
    const response = await request.post("/api/contact", {
      data: { name: "", email: "not-an-email", message: "hi" },
    });
    expect(response.status()).toBe(400);
  });
});

test.describe("SEO", () => {
  test("pages have a canonical link, hreflang alternates and Open Graph", async ({ page }) => {
    await page.goto("/sv/faq");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/sv\/faq$/);
    await expect(page.locator('link[rel="alternate"][hreflang="sv-SE"]')).toHaveAttribute("href", /\/sv\/faq$/);
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute("href", /\/faq$/);
    await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /og-image\.png$/);
    await expect(page).toHaveTitle(/Vanliga frågor/);
  });

  test("the demo is not indexable until SITE_INDEXABLE is set", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("the home and contact pages describe the clinic for search engines", async ({ page }) => {
    for (const path of ["/sv", "/contact"]) {
      await page.goto(path);
      const json = await page.locator('script[type="application/ld+json"]').first().textContent();
      const data = JSON.parse(json ?? "{}");
      expect(data["@type"], path).toBe("VeterinaryCare");
      expect(data.address.addressLocality, path).toBe("Vellinge");
    }
  });

  test("robots.txt and sitemap.xml are served", async ({ request }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    expect(await robots.text()).toContain("Disallow: /crm");
    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const xml = await sitemap.text();
    expect(xml).toContain("/sv/offers</loc>");
    expect(xml).toContain("/privacy</loc>");
    expect(xml).not.toContain("/portal");
  });

  test("the footer links to the legal pages and directions", async ({ page }) => {
    await page.goto("/sv");
    const footer = page.locator("footer");
    for (const href of ["/sv/privacy", "/sv/cookies", "/sv/terms", "/sv/contact#find-us"]) {
      await expect(footer.locator(`a[href="${href}"]`)).toHaveCount(1);
    }
  });

  test("no third-party social scripts are loaded", async ({ page }) => {
    const external: string[] = [];
    page.on("request", (r) => {
      if (/facebook|instagram/.test(new URL(r.url()).hostname)) external.push(r.url());
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(external).toEqual([]);
  });
});

test.describe("accessibility (axe, WCAG 2.2 AA)", () => {
  for (const path of ["/", "/sv", "/services", "/sv/services/surgery", "/offers", "/about", "/sv/team", "/faq", "/sv/visit", "/sv/shop", "/referral", "/blog", "/contact", "/book", "/privacy", "/sv/login", "/register"]) {
    test(`${path} has no serious or critical violations`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      const serious = results.violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`);
      expect(serious).toEqual([]);
    });
  }
});
