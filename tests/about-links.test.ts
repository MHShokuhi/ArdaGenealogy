import { describe, expect, it, vi } from "vitest";

vi.mock("../src/config", () => ({
  SITE: {
    siteUrl: "",
    repoUrl: "",
    sourceRepo: "not a url",
    arda: "http://insecure.example/",
    tolkienGateway: "",
    encyclopediaOfArda: "javascript:alert(1)",
  },
}));

import { renderAbout } from "../src/views/about";

describe("about page fallbacks", () => {
  it("renders unavailable sources as plain text and pending hosts as muted", () => {
    const html = renderAbout("en");
    expect(html).toContain('class="about-link"');
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("http://insecure");
    expect(html).toContain("muted");
  });
});
