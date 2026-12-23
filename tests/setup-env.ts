import { vi } from "vitest";

// Tests must not depend on a developer's local .env. The About page renders
// pending text when VITE_SITE_URL / VITE_REPO_URL are unset; stub them so the
// render test is deterministic on every machine and in CI.
vi.stubEnv("VITE_SITE_URL", "");
vi.stubEnv("VITE_REPO_URL", "");
