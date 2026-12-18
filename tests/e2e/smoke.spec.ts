import { expect, test } from "@playwright/test";

test.describe("public pages", () => {
  for (const path of ["/", "/sv", "/services", "/offers", "/sv/offers", "/about", "/faq", "/contact", "/book"]) {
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
});

test.describe("private pages fail closed when signed out", () => {
  for (const path of ["/portal", "/portal/account", "/portal/offers", "/crm", "/crm/team", "/crm/offers", "/mfa", "/sv/portal", "/sv/crm"]) {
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
