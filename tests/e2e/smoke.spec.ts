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

test.describe("contact API", () => {
  test("rejects invalid input", async ({ request }) => {
    const response = await request.post("/api/contact", {
      data: { name: "", email: "not-an-email", message: "hi" },
    });
    expect(response.status()).toBe(400);
  });
});
