import { describe, expect, it } from "vitest";
import {
  cleanGedcomName,
  foldLatin,
  normalizePersian,
  persianSkeleton,
  slugify,
  transliterate,
} from "../shared/normalize.mjs";

describe("normalization", () => {
  it("folds Latin diacritics and punctuation", () => {
    expect(foldLatin("Lúthien Tinúviel")).toBe("luthien tinuviel");
    expect(foldLatin("Théoden")).toBe("theoden");
    expect(foldLatin("Hugo /Bracegirdle/")).toBe("hugo bracegirdle");
    expect(foldLatin("Ar-Pharazôn")).toBe("ar pharazon");
  });

  it("handles Tolkien's special letters", () => {
    expect(foldLatin("Eðvarð")).toBe("edvard");
    expect(foldLatin("Þengel")).toBe("thengel");
    expect(foldLatin("Ælfwine")).toBe("aelfwine");
    expect(foldLatin("Straße")).toBe("strasse");
    expect(foldLatin("Đorđe")).toBe("dorde");
    expect(foldLatin("Kılıç")).toBe("kilic");
  });

  it("makes stable slugs", () => {
    expect(slugify("Frodo Baggins")).toBe("frodo-baggins");
    expect(slugify("? (3rd Prince of Dol Amroth)")).toBe("3rd-prince-of-dol-amroth");
  });

  it("cleans GEDCOM name syntax", () => {
    expect(cleanGedcomName("Frodo /Baggins/")).toBe("Frodo Baggins");
    expect(cleanGedcomName("''[[Laurefindil]]''")).toBe("Laurefindil");
    expect(cleanGedcomName("? (3rd Prince of Dol Amroth)")).toBe("3rd Prince of Dol Amroth");
    expect(cleanGedcomName('  "the Tall"  ')).toBe("the Tall");
    expect(cleanGedcomName('? ("Elrond")')).toBe("Elrond");
    expect(cleanGedcomName("? ('Elrond')")).toBe("Elrond");
  });

  it("normalizes Persian letters and digits", () => {
    expect(normalizePersian("فين‌رود")).toBe("فینرود");
    expect(normalizePersian("كوه")).toBe("کوه");
    expect(normalizePersian("۱۲۳")).toBe("123");
    expect(normalizePersian("١٢٣")).toBe("123");
  });

  it("transliterates Persian, keeping single spaces", () => {
    expect(transliterate("آردا")).toBe("arda");
    expect(transliterate("فرودو بگینز")).toBe("frudu bginz");
  });

  it("builds a lossy Persian consonant skeleton", () => {
    expect(persianSkeleton("فرودو")).toBe("frd");
    expect(persianSkeleton("گندالف")).toBe("gndlf");
    expect(persianSkeleton("آراگورن")).toBe("rgrn");
    expect(persianSkeleton("لوتین")).toBe("ltn");
  });
});
