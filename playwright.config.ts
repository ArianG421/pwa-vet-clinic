import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;

// End-to-end tests against a production build (`npm run test:e2e` builds
// first). Supabase is pointed at an unreachable placeholder: public pages
// must render without it and private pages must fail closed (redirect to
// login), so no real project or customer data is ever touched.
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
    env: {
      NEXT_PUBLIC_SUPABASE_URL: "https://placeholder.invalid",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "placeholder",
    },
  },
});
