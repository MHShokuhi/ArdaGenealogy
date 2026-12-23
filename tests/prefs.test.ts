// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_LOCALE } from "../src/i18n";
import { readLocale, saveLocale } from "../src/lib/prefs";

describe("locale preference", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("reads a stored locale and ignores invalid values", () => {
    localStorage.setItem("arda-genealogy.language", "en");
    expect(readLocale()).toBe("en");
    localStorage.setItem("arda-genealogy.language", "xx");
    expect(readLocale()).toBe(DEFAULT_LOCALE);
  });

  it("saves the locale", () => {
    saveLocale("en");
    expect(localStorage.getItem("arda-genealogy.language")).toBe("en");
  });

  it("falls back when storage throws", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    });
    expect(readLocale()).toBe(DEFAULT_LOCALE);
    expect(() => saveLocale("en")).not.toThrow();
  });
});
