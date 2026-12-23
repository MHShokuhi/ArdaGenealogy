import { describe, expect, it } from "vitest";
import { latinSkeleton, type SearchablePerson, searchPeople } from "../src/lib/search";

const people: SearchablePerson[] = [
  {
    key: "frodo",
    name: "Frodo Baggins",
    aliases: ["Ring-bearer"],
    title: "Hobbit of the Shire",
    nation: "hobbit",
    birth: {
      era: "TA",
      raw: "2968",
      year: 2968,
      day: null,
      month: null,
      estimated: false,
    },
  },
  {
    key: "gandalf",
    name: "Gandalf",
    aliases: ["Mithrandir", "Olórin"],
    title: "Wizard",
    nation: "maiar",
  },
  {
    key: "luthien",
    name: "Lúthien Tinúviel",
    aliases: ["Tinúviel"],
    title: "Princess of Doriath",
    nation: "elf",
  },
  {
    key: "sam",
    name: "Samwise Gamgee",
    aliases: ["Sam"],
    title: "Mayor of the Shire",
    nation: "hobbit",
  },
];

function keys(query: string, list = people): string[] {
  return searchPeople(list, query).map((result) => result.person.key);
}

describe("searchPeople", () => {
  it("matches names without accents", () => {
    expect(keys("luthien")).toEqual(["luthien"]);
    expect(keys("Lúthien")).toEqual(["luthien"]);
  });

  it("matches aliases and titles", () => {
    expect(keys("mithrandir")).toContain("gandalf");
    expect(keys("mayor")).toContain("sam");
    expect(keys("ring bearer")).toContain("frodo");
  });

  it("matches Persian transliterations", () => {
    expect(keys("فرودو")).toContain("frodo");
    expect(keys("گندالف")).toContain("gandalf");
    expect(keys("لوتین")).toContain("luthien");
  });

  it("matches a near-miss Persian spelling against a Persian name", () => {
    const list: SearchablePerson[] = [{ key: "luthien", name: "Lúthien", nameFa: "لوتین" }];
    expect(keys("لوتن", list)).toContain("luthien");
  });

  it("ranks a closer Persian transliteration above a short consonant collision", () => {
    const list: SearchablePerson[] = [
      { key: "luthien", name: "Lúthien Tinúviel" },
      { key: "elatan", name: "Elatan" },
      { key: "amroth", name: "Amroth", title: "King of Lórien" },
      { key: "maeglin", name: "Maeglin", aliases: ["Lómion"] },
    ];
    expect(searchPeople(list, "لوتین")[0]?.person.key).toBe("luthien");
  });

  it("requires every token to match", () => {
    expect(keys("frodo hobbit")).toContain("frodo");
    expect(keys("frodo dragon")).toEqual([]);
  });

  it("is scoped to the list it is given", () => {
    const scoped = people.filter((person) => person.nation === "hobbit");
    expect(keys("gandalf", scoped)).toEqual([]);
    expect(keys("sam", scoped)).toEqual(["sam"]);
  });

  it("ranks an exact name above a title match", () => {
    const results = searchPeople(people, "sam");
    expect(results[0]?.person.key).toBe("sam");
  });

  it("returns nothing for an empty query", () => {
    expect(searchPeople(people, "   ")).toEqual([]);
  });

  it("normalizes ZWNJ, Arabic yeh/kaf and Persian digits", () => {
    const list: SearchablePerson[] = [
      { key: "middle", name: "Middle-earth", nameFa: "سرزمین میانه" },
      { key: "halfelf", name: "Half-elf", nameFa: "نیمه‌اِلف" },
      { key: "mountain", name: "Mountain", nameFa: "کوه" },
      { key: "luthien", name: "Lúthien", nameFa: "لوتین" },
      { key: "dated", name: "Dated", nameFa: "فرودو 2968" },
    ];
    expect(keys("سرزمین", list)).toContain("middle");
    expect(keys("نیمه‌اِلف", list)).toContain("halfelf");
    expect(keys("كوه", list)).toContain("mountain");
    expect(keys("لوتين", list)).toContain("luthien");
    expect(keys("فرودو ۲۹۶۸", list)).toContain("dated");
  });

  it("matches short tokens by prefix", () => {
    expect(keys("sa")).toContain("sam");
    expect(keys("فر")).toContain("frodo");
  });

  it("prepares each person once and stays consistent", () => {
    let reads = 0;
    const person: SearchablePerson = {
      key: "elrond",
      get name() {
        reads++;
        return "Elrond";
      },
    };
    const first = searchPeople([person], "elrond").map((result) => result.score);
    const second = searchPeople([person], "elrond").map((result) => result.score);
    expect(second).toEqual(first);
    expect(reads).toBe(1);
  });

  it("matches a Persian word one edit away and rejects one two edits away", () => {
    const list: SearchablePerson[] = [{ key: "gandalf", name: "Gandalf", nameFa: "گندالف" }];
    expect(keys("گنداله", list)).toContain("gandalf");
    expect(keys("گنذق", list)).toEqual([]);
  });

  it("scores an exact transliteration without falling through the skeleton", () => {
    const list: SearchablePerson[] = [{ key: "frodo", name: "Frodo", nameFa: "فرودو" }];
    expect(keys("فرودو", list)).toContain("frodo");
  });

  it("ranks a literal Persian match above a fuzzy skeleton match", () => {
    const list: SearchablePerson[] = [
      { key: "thrain", name: "Thráin", nameFa: "تراین" },
      { key: "thorondir", name: "Thorondir", nameFa: "توروندیر" },
      { key: "turin", name: "Túrin", nameFa: "تورین" },
    ];
    expect(keys("تورین", list)[0]).toBe("turin");
  });

  it("builds consonant skeletons", () => {
    expect(latinSkeleton("Frodo")).toBe("frd");
    expect(latinSkeleton("Gandalf")).toBe("gndlf");
    expect(latinSkeleton("Aragorn")).toBe("rgrn");
  });
});
