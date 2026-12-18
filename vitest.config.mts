import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

// Unit tests for plain logic (no DOM). UI and full flows are covered by the
// Playwright tests in tests/e2e; database access rules by
// supabase/tests/access-control.sh.
export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
  },
});
