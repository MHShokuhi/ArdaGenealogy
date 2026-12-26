import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    setupFiles: ["./tests/setup-env.ts"],
    // Coverage runs on small CI builders are several times slower than a dev
    // machine; give route-render tests headroom without changing their asserts.
    testTimeout: 30_000,
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts", "scripts/**/*.mjs", "shared/**/*.mjs"],
      // Entry-point scripts are exercised only by running the app/CLI itself;
      // build-arda-links.mjs is network-bound and its pure helpers are covered
      // by tests/arda-links.test.ts.
      exclude: [
        "src/main.ts",
        "scripts/build-data.mjs",
        "scripts/build-arda-links.mjs",
        "src/env.d.ts",
      ],
      reporter: ["text", "html"],
      // The suite currently covers everything; keep a high floor so a
      // regression fails CI instead of slipping through.
      thresholds: {
        statements: 95,
        branches: 95,
        functions: 95,
        lines: 95,
      },
    },
  },
});
