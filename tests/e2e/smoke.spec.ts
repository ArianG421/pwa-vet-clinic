import { expect, test } from "@playwright/test";

test.describe("public pages", () => {
  for (const path of ["/", "/sv", "/services", "/pricing", "/about", "/faq", "/contact", "/book"]) {
    test(`${path} renders`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible();
    });
  }

  test("has no horizontal scroll", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("private pages fail closed when signed out", () => {
  for (const path of ["/portal", "/crm", "/sv/portal", "/sv/crm"]) {
    test(`${path} redirects to login`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login\?redirect=/);
    });
  }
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

  for (const path of ["/", "/services", "/pricing", "/about", "/contact", "/book", "/login"]) {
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
