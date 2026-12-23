import { afterEach, describe, expect, it, vi } from "vitest";

describe("about page with configured hosts", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("links the deployment and repository when configured", async () => {
    vi.stubEnv("VITE_SITE_URL", "https://example.com");
    vi.stubEnv("VITE_REPO_URL", "https://github.com/x/y");
    vi.resetModules();
    const { renderAbout } = await import("../src/views/about");
    const html = renderAbout("en");
    expect(html).toContain("https://example.com");
    expect(html).toContain("https://github.com/x/y");
    expect(html).not.toContain("about.deploymentPending");
    expect(html).not.toContain("about.repoPending");
  });
});
