import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  assertArdaUrl,
  assertNoteSourceUrls,
  CURATED_DATA_FILES,
  loadCurated,
  readJson,
  TREES,
} from "../scripts/lib/config.mjs";
import { assertMatched, buildSearchIndex, runBuild, writeData } from "../scripts/lib/emit.mjs";
import { buildTree } from "../scripts/lib/model.mjs";

const created: string[] = [];

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "arda-build-"));
  created.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of created.splice(0)) rmSync(dir, { recursive: true, force: true });
  vi.restoreAllMocks();
});

describe("curated config", () => {
  it("throws when a curated file is missing", () => {
    const root = tempDir();
    expect(() => loadCurated(root)).toThrow(/Missing curated data file data\/arda-links\.json/);
    expect(() => readJson("notes.json", "{ notes: [] }", root)).toThrow(
      /Missing curated data file/,
    );
  });

  it("rejects malformed curated JSON", () => {
    const root = tempDir();
    mkdirSync(join(root, "data"));
    writeFileSync(join(root, "data", "notes.json"), "{ not json");
    expect(() => readJson("notes.json", "{ notes: [] }", root)).toThrow(
      /Invalid JSON in data\/notes\.json/,
    );
  });

  it("rejects curated files with the wrong structure", () => {
    const root = tempDir();
    mkdirSync(join(root, "data"));
    const write = (file: string, value: unknown) =>
      writeFileSync(join(root, "data", file), JSON.stringify(value));
    write("arda-links.json", { byNameAndTitle: {}, byName: {} });
    write("arda-links.overrides.json", { byNameAndTitle: {}, byName: {} });
    write("overrides.json", { people: {} });
    write("names-fa.json", { names: {} });
    write("arda-place-links.json", { places: {} });
    write("notes.json", { notes: [] });
    expect(() => loadCurated(root)).not.toThrow();
    write("notes.json", { notes: {} });
    expect(() => loadCurated(root)).toThrow(/Invalid structure in data\/notes\.json/);

    write("notes.json", { notes: [] });
    write("overrides.json", {});
    expect(() => loadCurated(root)).not.toThrow();
    write("overrides.json", { people: { "bad entry": "nope" } });
    expect(() => loadCurated(root)).toThrow(/data\/overrides\.json.*bad entry/);
    write("overrides.json", { people: { "bad tree": { searchTree: "atni" } } });
    expect(() => loadCurated(root)).toThrow(/data\/overrides\.json.*searchTree/);
    write("overrides.json", { people: { "bad type": { searchTree: 3 } } });
    expect(() => loadCurated(root)).toThrow(/data\/overrides\.json.*searchTree/);
    write("overrides.json", { people: {} });
  });

  it("reads every file listed in CURATED_DATA_FILES", () => {
    const root = tempDir();
    const write = (file: string, value: unknown) => {
      mkdirSync(join(root, "data"), { recursive: true });
      writeFileSync(join(root, "data", file), JSON.stringify(value));
    };
    const all: Record<string, unknown> = {
      "arda-links.json": { byNameAndTitle: {}, byName: {} },
      "arda-links.overrides.json": { byNameAndTitle: {}, byName: {} },
      "arda-place-links.json": { places: {} },
      "names-fa.json": { names: {} },
      "notes.json": { notes: [] },
      "overrides.json": { people: {} },
    };
    for (const [file, value] of Object.entries(all)) write(file, value);

    for (const file of CURATED_DATA_FILES) {
      rmSync(join(root, "data", file));
      expect(() => loadCurated(root)).toThrow(file);
      write(file, all[file]);
    }
  });

  it("tolerates notes without sources and a missing notes list", () => {
    expect(() =>
      assertNoteSourceUrls({ notes: [{ id: "n", fa: "f", en: "e" }] } as never),
    ).not.toThrow();
    expect(() => assertNoteSourceUrls({} as never)).not.toThrow();
  });

  it("rejects malformed and untrusted note source URLs", () => {
    const note = (url: string) => ({
      id: "n1",
      fa: "fa",
      en: "en",
      sources: [{ label: "source", url }],
    });
    expect(() => assertNoteSourceUrls({ notes: [note("not a url")] })).toThrow(
      /Invalid source URL for note n1/,
    );
    expect(() => assertNoteSourceUrls({ notes: [note("http://arda.ir/x")] })).toThrow(
      /Untrusted source URL for note n1/,
    );
    expect(() => assertNoteSourceUrls({ notes: [note("https://example.com/x")] })).toThrow(
      /Untrusted source URL/,
    );
    expect(() => assertNoteSourceUrls({ notes: [note("https://arda.ir/x")] })).not.toThrow();
  });

  it("rejects non-Arda and tag URLs", () => {
    expect(() => assertArdaUrl("https://example.com/person", "Test")).toThrow(
      /Invalid Arda link for Test/,
    );
    expect(() => assertArdaUrl("https://arda.ir/tag/foo/", "Test")).toThrow(
      /Tag page instead of an article/,
    );
    expect(() => assertArdaUrl(null, "Test")).not.toThrow();
  });
});

describe("build assertions", () => {
  it("fails on unmatched override keys", () => {
    expect(() => assertMatched("override keys", ["used", "orphan"], new Set(["used"]))).toThrow(
      /override keys: 1 unmatched \(orphan\)/,
    );
    expect(() => assertMatched("override keys", ["used"], new Set(["used"]))).not.toThrow();
    expect(() => assertMatched("override keys", ["a", "b", "c", "d"], new Set())).toThrow(
      /4 unmatched \(a, b, c, \.\.\.\)/,
    );
  });
});

describe("search index", () => {
  it("warns about identity collisions inside a tree and tolerates unknown tree ids", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const person = (name: string, identity: string, extra = {}) => ({
      key: `p:${name}`,
      identity,
      name,
      aliases: [],
      title: null,
      nation: null,
      birth: null,
      ...extra,
    });
    const eldar = {
      meta: { id: "eldar" },
      people: {
        "p:A": person("A", "same|b1", { nameFa: "الف" }),
        "p:B": person("B", "same|b1"),
        "p:D": person("D", "same|b2"),
        "p:E": person("E", "same|b2"),
        "p:F": person("F", "same|b3"),
        "p:G": person("G", "same|b3"),
        "p:H": person("H", "same|b4"),
        "p:I": person("I", "same|b4"),
      },
    };
    const mystery = {
      meta: { id: "mystery" },
      people: { "p:C": person("C", "other|b2") },
    };

    const index = buildSearchIndex([eldar, mystery] as never);
    expect(index.length).toBeGreaterThan(3);
    expect(index.some((entry) => entry.nameFa === "الف")).toBe(true);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("identity collisions"));
  });

  it("honours a searchTree override and falls back when that tree is absent", () => {
    const person = (name: string, identity: string, extra = {}) => ({
      key: `p:${name}`,
      identity,
      name,
      aliases: [],
      title: null,
      nation: null,
      birth: null,
      ...extra,
    });
    const eldar = {
      meta: { id: "eldar" },
      people: {
        "p:A": person("A", "same|b1"),
        "p:B": person("B", "other|b2", { searchTree: "casari" }),
      },
    };
    const atani = {
      meta: { id: "atani" },
      people: { "p:A2": person("A2", "same|b1", { searchTree: "atani" }) },
    };

    expect(buildSearchIndex([eldar, atani] as never).map((entry) => entry.tree)).toEqual([
      "atani",
      "eldar",
    ]);
  });

  it("writes trees and a manifest, with and without a combined tree", () => {
    const dir = tempDir();
    const manifestOf = () =>
      JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")) as {
        totals: { people: number; families: number; searchEntries: number };
      };
    const eldar = {
      meta: { id: "eldar", combined: false },
      stats: { people: 2, families: 1 },
    };
    writeData(dir, [eldar] as never, [{ name: "A" }] as never);
    expect(existsSync(join(dir, "trees", "eldar.json"))).toBe(true);
    expect(manifestOf().totals).toEqual({ people: 1, families: 0, searchEntries: 1 });

    const combined = { meta: { id: "arda", combined: true }, stats: { people: 9, families: 4 } };
    writeData(dir, [combined] as never, [] as never);
    expect(manifestOf().totals).toEqual({ people: 9, families: 4, searchEntries: 0 });
  });

  it("runs the full build into a temp directory", () => {
    const dir = tempDir();
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const { built, searchIndex } = runBuild({ outDir: dir });
    expect(built).toHaveLength(TREES.length);
    expect(searchIndex.length).toBeGreaterThan(0);
    expect(searchIndex.find((entry) => entry.name === "Aragorn")?.tree).toBe("atani");
    for (const tree of built) {
      for (const person of Object.values(tree.people)) {
        expect("identity" in person).toBe(false);
        expect("searchTree" in person).toBe(false);
      }
    }
    expect(existsSync(join(dir, "manifest.json"))).toBe(true);
    expect(log).toHaveBeenCalledWith(expect.stringContaining("Built ArdaGenealogy data"));
  });
});

describe("model", () => {
  const emptyInputs = {
    links: { byNameAndTitle: {}, byName: {} },
    notesConfig: { notes: [] },
    overridesConfig: {},
    namesConfig: {},
    placeLinks: {},
  };
  const emptyUsage = () => ({
    links: new Set<string>(),
    overrides: new Set<string>(),
    notes: new Set<string>(),
  });

  it("throws on duplicate INDI ids", () => {
    const dir = tempDir();
    writeFileSync(
      join(dir, "duplicate.ged"),
      `0 @I1@ INDI
1 NAME Alpha
0 @I1@ INDI
1 NAME Beta
`,
    );
    const definition = TREES.find((tree) => tree.id === "eldar");
    if (!definition) throw new Error("eldar tree is missing");
    expect(() =>
      buildTree({ ...definition, file: "duplicate.ged" }, emptyInputs, emptyUsage(), dir),
    ).toThrow(/duplicate INDI id I1/);
  });

  it("applies overrides before identity is computed", () => {
    const dir = tempDir();
    writeFileSync(
      join(dir, "override.ged"),
      `0 @I1@ INDI
1 NAME Test Person
1 BIRT
2 DATE 100
`,
    );
    const definition = TREES.find((tree) => tree.id === "eldar");
    if (!definition) throw new Error("eldar tree is missing");
    const tree = buildTree(
      { ...definition, file: "override.ged" },
      {
        ...emptyInputs,
        overridesConfig: {
          people: {
            "test person": {
              birth: { era: null, raw: "200", year: 200, day: null, month: null, estimated: false },
              searchTree: "atani",
            },
          },
        },
      },
      emptyUsage(),
      dir,
    );
    const person = Object.values(tree.people)[0];
    expect(person?.birth?.year).toBe(200);
    expect((person as { identity?: string }).identity).toBe("test person|b200");
    expect((person as { searchTree?: string }).searchTree).toBe("atani");
  });

  it("throws on a parentage cycle", () => {
    const dir = tempDir();
    writeFileSync(
      join(dir, "cycle.ged"),
      `0 @I1@ INDI
1 NAME Alpha
1 FAMC @F1@
0 @I2@ INDI
1 NAME Beta
1 FAMC @F2@
0 @F1@ FAM
1 HUSB @I2@
1 CHIL @I1@
0 @F2@ FAM
1 HUSB @I1@
1 CHIL @I2@
`,
    );
    const definition = TREES.find((tree) => tree.id === "eldar");
    if (!definition) throw new Error("eldar tree is missing");
    expect(() =>
      buildTree(
        { ...definition, file: "cycle.ged" },
        {
          links: { byNameAndTitle: {}, byName: {} },
          notesConfig: { notes: [] },
          overridesConfig: {},
          namesConfig: {},
          placeLinks: {},
        },
        { links: new Set(), overrides: new Set(), notes: new Set() },
        dir,
      ),
    ).toThrow(/parentage cycle/);
  });

  function buildFixture(gedcom: string, inputs = emptyInputs) {
    const dir = tempDir();
    writeFileSync(join(dir, "fixture.ged"), gedcom);
    const definition = TREES.find((tree) => tree.id === "eldar");
    if (!definition) throw new Error("eldar tree is missing");
    return buildTree({ ...definition, file: "fixture.ged" }, inputs, emptyUsage(), dir);
  }

  it("uses death for identity and applies titled and display overrides", () => {
    const tree = buildFixture(
      `0 @I1@ INDI
1 NAME Dead One
1 TITL Late King
1 DEAT
2 DATE 100
`,
      {
        ...emptyInputs,
        overridesConfig: {
          people: {
            "dead one|late king": {
              title: "Later King",
              death: { era: null, raw: "200", year: 200, day: null, month: null, estimated: false },
              ardaUrl: "https://arda.ir/one/",
              nameFa: "مرده",
              noteIds: ["unknown-parents"],
            },
          },
        },
      },
    );
    const person = Object.values(tree.people)[0]!;
    expect(person.death?.year).toBe(200);
    expect(person.title).toBe("Later King");
    expect(person.ardaUrl).toBe("https://arda.ir/one/");
    expect(person.nameFa).toBe("مرده");
    expect((person as { identity?: string }).identity).toBe("dead one|d200");
  });

  it("assigns keys independently of GEDCOM record order", () => {
    const records = `0 @I2@ INDI
1 NAME Same
0 @I1@ INDI
1 NAME Same
0 @I3@ INDI
1 NAME Same
1 TITL Title
`;
    const reversed = records
      .trim()
      .split(/(?=^0 )/m)
      .reverse()
      .join("\n");
    const forwardKeys = Object.keys(buildFixture(records).people);
    const reversedKeys = Object.keys(buildFixture(reversed).people);
    expect(reversedKeys).toEqual(forwardKeys);
  });

  it("suffixes colliding keys and falls back to the GEDCOM id", () => {
    const tree = buildFixture(`0 @I1@ INDI
1 NAME Same
0 @I2@ INDI
1 NAME Same
1 TITL Title
0 @I3@ INDI
1 NAME Same
1 TITL Title
0 @I4@ INDI
1 NAME ...
0 @I5@ INDI
1 NAME Same
1 TITL Title
0 @I6@ INDI
1 SEX M
`);
    expect(Object.keys(tree.people)).toEqual([
      "eldar:p:I4",
      "eldar:p:same",
      "eldar:p:same-2",
      "eldar:p:same-3",
      "eldar:p:same-title",
      "eldar:p:unnamed-i6",
    ]);
  });

  it("throws on missing family members and multi-family parentage", () => {
    expect(() =>
      buildFixture(`0 @I1@ INDI
1 NAME A
0 @F1@ FAM
1 HUSB @I9@
`),
    ).toThrow(/HUSB @I9@ of F1 is missing/);

    expect(() =>
      buildFixture(`0 @I1@ INDI
1 NAME A
0 @F1@ FAM
1 CHIL
`),
    ).toThrow(/Missing child null/);

    expect(() =>
      buildFixture(`0 @F1@ FAM
0 @F1@ FAM
`),
    ).toThrow(/duplicate FAM id F1/);

    expect(() =>
      buildFixture(`0 @I1@ INDI
1 NAME A
1 FAMC @F9@
`),
    ).toThrow(/points at missing family/);

    const reconciled = buildFixture(`0 @I1@ INDI
1 NAME Child
1 FAMC @F1@
0 @I2@ INDI
1 NAME Parent
0 @F1@ FAM
1 HUSB @I2@
`);
    expect(
      Object.values(reconciled.people).find((person) => person.name === "Child")?.parents,
    ).toHaveLength(1);

    expect(() =>
      buildFixture(`0 @I1@ INDI
1 NAME Child
0 @I2@ INDI
1 NAME Pa
0 @I3@ INDI
1 NAME Ma
0 @F1@ FAM
1 HUSB @I2@
1 CHIL @I1@
0 @F2@ FAM
1 WIFE @I3@
1 CHIL @I1@
`),
    ).toThrow(/child of more than one family/);
  });

  it("rejects place links that are not Arda URLs", () => {
    const placeLinks = { shire: "http://example.com/shire" };
    expect(() =>
      buildFixture(
        `0 @I1@ INDI
1 NAME A
1 BIRT
2 PLAC Shire
`,
        { ...emptyInputs, placeLinks },
      ),
    ).toThrow(/Invalid place link for Shire/);
    expect(() =>
      buildFixture(
        `0 @I1@ INDI
1 NAME A
1 DEAT
2 PLAC Shire
`,
        { ...emptyInputs, placeLinks },
      ),
    ).toThrow(/Invalid place link for Shire/);
  });

  it("sorts root and family groups that share a generation", () => {
    const tree = buildFixture(`0 @I1@ INDI
1 NAME Anchor
0 @I2@ INDI
1 NAME Married In
0 @I3@ INDI
1 NAME Orphan
0 @F1@ FAM
1 HUSB @I1@
1 WIFE @I2@
0 @F2@ FAM
1 CHIL @I2@
1 CHIL @I3@
`);
    const row = tree.components[0]?.generations.find((generation) => generation.index === 0);
    const keys = row?.groups.map((group) => group.familyKey) ?? [];
    expect(keys).toContain(null);
    expect(keys).toContain("eldar:f:F2");
  });

  it("aligns a married-in spouse with the spouse's generation", () => {
    const tree = buildFixture(`0 @I1@ INDI
1 NAME Founder
1 FAMS @F1@
0 @I2@ INDI
1 NAME Heir
1 FAMC @F1@
1 FAMS @F2@
0 @I3@ INDI
1 NAME Married In
1 FAMS @F2@
1 FAMS @F3@
0 @I4@ INDI
1 NAME Child
1 FAMC @F3@
0 @F1@ FAM
1 HUSB @I1@
1 CHIL @I2@
0 @F2@ FAM
1 HUSB @I3@
1 WIFE @I2@
0 @F3@ FAM
1 HUSB @I3@
1 CHIL @I4@
`);
    const rowOf = (name: string) => {
      for (const component of tree.components) {
        for (const generation of component.generations) {
          for (const group of generation.groups) {
            for (const key of group.childKeys) {
              if (tree.people[key]?.name === name) return generation.index;
            }
          }
        }
      }
      return -1;
    };
    expect(rowOf("Heir")).toBe(1);
    expect(rowOf("Married In")).toBe(1);
    expect(rowOf("Child")).toBe(2);
  });

  it("keeps isolated people and parentless family groups in one generation", () => {
    const tree = buildFixture(`0 @I1@ INDI
1 NAME Lonely
0 @I2@ INDI
1 NAME Orphan
0 @F1@ FAM
1 CHIL @I2@
`);
    expect(Object.keys(tree.people)).toHaveLength(2);
    const orphanGroup = tree.components
      .flatMap((component) => component.generations)
      .flatMap((generation) => generation.groups)
      .find((group) => group.familyKey === "eldar:f:F1");
    expect(orphanGroup?.unknownParents).toBe(true);
  });

  it("matches notes by name and title, skipping mismatches and missing sources", () => {
    const tree = buildFixture(
      `0 @I1@ INDI
1 NAME Alpha
1 TITL King
`,
      {
        ...emptyInputs,
        notesConfig: {
          notes: [
            { id: "by-name", fa: "f", en: "e", match: { names: ["Alpha"] } },
            { id: "by-title", fa: "f", en: "e", match: { titles: ["King"] } },
            { id: "wrong-title", fa: "f", en: "e", match: { titles: ["Queen"] } },
            { id: "no-match", fa: "f", en: "e", match: {} },
          ],
        },
      } as never,
    );
    const person = Object.values(tree.people)[0]!;
    expect(person.noteIds).toEqual(["by-name", "by-title"]);
    expect(tree.notes["by-name"]?.sources).toEqual([]);
  });

  it("tolerates an empty notes config", () => {
    const tree = buildFixture(
      `0 @I1@ INDI
1 NAME Alpha
`,
      { ...emptyInputs, notesConfig: {} } as never,
    );
    expect(tree.notes).toEqual({});
  });

  it("throws when an override references an unknown note id", () => {
    expect(() =>
      buildFixture(
        `0 @I1@ INDI
1 NAME Alpha
`,
        {
          ...emptyInputs,
          overridesConfig: { people: { alpha: { noteIds: ["ghost"] } } },
        },
      ),
    ).toThrow(/unknown note id ghost/);
  });
});
