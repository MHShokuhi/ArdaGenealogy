import { describe, expect, it } from "vitest";
import { cleanEnv, SITE } from "../src/config";

describe("site config", () => {
  it("cleans env values", () => {
    expect(cleanEnv(undefined)).toBe("");
    expect(cleanEnv("")).toBe("");
    expect(cleanEnv("https://example.com/")).toBe("https://example.com");
    expect(cleanEnv("https://example.com/path")).toBe("https://example.com/path");
  });

  it("exposes the public source links", () => {
    expect(SITE.sourceRepo).toContain("https://");
    expect(SITE.arda).toBe("https://arda.ir/");
  });
});
