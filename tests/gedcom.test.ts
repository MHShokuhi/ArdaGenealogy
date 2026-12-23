import { describe, expect, it } from "vitest";
import {
  child,
  children,
  childValue,
  parseGedcom,
  readNames,
  xrefId,
} from "../scripts/lib/gedcom.mjs";

const fixture = `0 HEAD
1 CHAR UTF-8
0 @I1@ INDI
1 NAME Frodo /Baggins/
1 SEX M
1 BIRT
2 TYPE TA
2 DATE 2968
2 PLAC Hobbiton
1 FAMC @F1@
0 @I2@ INDI
1 NAME Bilbo /Baggins/
0 @F1@ FAM
1 HUSB @I2@
1 CHIL @I1@
0 TRLR
`;

describe("parseGedcom", () => {
  it("parses records and nested children", () => {
    const records = parseGedcom(fixture);
    expect(records).toHaveLength(5);
    expect(records.map((record) => record.tag)).toEqual(["HEAD", "INDI", "INDI", "FAM", "TRLR"]);
    const frodo = records[1];
    expect(frodo).toBeDefined();
    expect(xrefId(frodo!)).toBe("I1");
    expect(childValue(frodo, "NAME")).toBe("Frodo /Baggins/");
    expect(childValue(frodo, "SEX")).toBe("M");
    expect(child(frodo, "BIRT")?.children.map((item) => item.tag)).toEqual([
      "TYPE",
      "DATE",
      "PLAC",
    ]);
    expect(childValue(child(frodo, "BIRT"), "PLAC")).toBe("Hobbiton");
  });

  it("wraps repeated tags in arrays", () => {
    const records = parseGedcom(`0 @I1@ INDI
1 NAME First
1 NAME Second
`);
    expect(children(records[0], "NAME").map((name) => name.value)).toEqual(["First", "Second"]);
  });

  it("handles a BOM and CRLF line endings", () => {
    const records = parseGedcom("\uFEFF0 HEAD\r\n1 CHAR UTF-8\r\n0 TRLR\r\n");
    expect(records).toHaveLength(2);
    expect(childValue(records[0], "CHAR")).toBe("UTF-8");
  });

  it("rejects a malformed line", () => {
    expect(() => parseGedcom("not gedcom")).toThrow(/Invalid GEDCOM line/);
  });

  it("rejects an orphaned child line", () => {
    expect(() => parseGedcom("1 NAME Nobody\n")).toThrow(/no level-0 parent/);
  });

  it("tolerates records without xref ids and missing lookups", () => {
    const records = parseGedcom("0 HEAD\n1 CHAR UTF-8\n0 TRLR\n");
    expect(xrefId(records[0]!)).toBe("");
    expect(child(undefined, "NAME")).toBeUndefined();
    expect(children(undefined, "NAME")).toEqual([]);
    expect(childValue(undefined, "NAME")).toBeUndefined();
  });
});

describe("readNames", () => {
  it("keeps a real primary name and deduplicates aliases", () => {
    const [record] = parseGedcom(`0 @I1@ INDI
1 NAME Frodo /Baggins/
1 NAME Frodo Baggins
1 NAME Underhill
`);
    expect(readNames(record!)).toEqual({
      name: "Frodo Baggins",
      aliases: ["Underhill"],
      title: null,
      unnamed: false,
    });
  });

  it("falls back to the title, then to the caller's fallback", () => {
    const [titled] = parseGedcom(`0 @I1@ INDI
1 NAME ?
1 TITL King of Gondor
`);
    expect(readNames(titled!)).toEqual({
      name: "King of Gondor",
      aliases: [],
      title: "King of Gondor",
      unnamed: true,
    });

    const [bare] = parseGedcom("0 @I2@ INDI\n1 NAME ?\n");
    expect(readNames(bare!, () => "Unnamed I2").name).toBe("Unnamed I2");
    expect(readNames(bare!).name).toBe("");

    const [noName] = parseGedcom("0 @I3@ INDI\n1 TITL Chieftain\n");
    expect(readNames(noName!).name).toBe("Chieftain");
  });
});
