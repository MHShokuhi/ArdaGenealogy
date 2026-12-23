import { describe, expect, it } from "vitest";
import { DICTIONARIES, direction, t, tCount, tHtml } from "../src/i18n";

describe("translations", () => {
  it("has the same keys in both languages", () => {
    const fa = Object.keys(DICTIONARIES.fa).sort();
    const en = Object.keys(DICTIONARIES.en).sort();
    expect(fa).toEqual(en);
  });

  it("has no empty strings", () => {
    for (const [locale, dictionary] of Object.entries(DICTIONARIES)) {
      for (const [key, value] of Object.entries(dictionary)) {
        expect(value.trim(), `${locale}: ${key}`).not.toBe("");
      }
    }
  });

  it("fills placeholders and keeps unknown ones visible", () => {
    expect(t("en", "tree.generation", { n: 3 })).toBe("Generation 3");
    expect(t("fa", "tree.generation", { n: "۳" })).toContain("۳");
    expect(t("en", "tree.generation", {})).toBe("Generation {n}");
  });

  it("uses the singular form for one counted item", () => {
    expect(tCount("en", "home.card.people", 1, { count: "1" })).toBe("1 person");
    expect(tCount("en", "home.card.people", 2, { count: "2" })).toBe("2 people");
    expect(tCount("en", "tree.group.children", 1, { count: "1" })).toBe("1 child");
    expect(tCount("en", "search.resultCount", 1, { count: "1" })).toBe("Showing 1 result");
    expect(tCount("fa", "home.card.people", 1, { count: "۱" })).toBe("۱ نفر");
  });

  it("falls back to English and then the key", () => {
    expect(t("fa", "nav.home")).toBe("خانه");
    expect(t("en", "does.not.exist")).toBe("does.not.exist");
  });

  it("interpolates html templates, escaping values and keeping missing keys", () => {
    expect(String(tHtml("en", "tree.group.parents", { names: "<b>" }))).toContain("&lt;b&gt;");
    expect(String(tHtml("en", "does.not.exist"))).toBe("does.not.exist");
    expect(String(tHtml("fa", "nav.home"))).toBe("خانه");
  });

  it("sets text direction", () => {
    expect(direction("fa")).toBe("rtl");
    expect(direction("en")).toBe("ltr");
  });
});
