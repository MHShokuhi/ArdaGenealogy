import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { foldLatin } from "../shared/normalize.mjs";
import { searchPeople } from "../src/lib/search";
import type { TreeData } from "../src/types";
import { validateManifest, validateSearchIndex, validateTree } from "./contract";

const DATA = join(process.cwd(), "public", "data");
const TREE_IDS = ["eldar", "atanatari", "atani", "casari", "periandi", "arda"] as const;

function readJson(...parts: string[]): unknown {
  const file = join(DATA, ...parts);
  if (!existsSync(file)) throw new Error(`Missing ${file}; run npm run data:build first`);
  return JSON.parse(readFileSync(file, "utf8"));
}

const manifest = validateManifest(readJson("manifest.json"));
const trees = Object.fromEntries(
  TREE_IDS.map((id) => [id, validateTree(readJson("trees", `${id}.json`), id)]),
) as Record<(typeof TREE_IDS)[number], TreeData>;
const searchIndex = validateSearchIndex(readJson("search-index.json"), trees);

describe("manifest", () => {
  it("lists the six trees in display order", () => {
    expect(manifest.trees.map((tree) => tree.id)).toEqual([...TREE_IDS]);
    expect(manifest.trees.at(-1)?.combined).toBe(true);
  });

  it("has a data hash and totals", () => {
    expect(manifest.dataHash).toMatch(/^[0-9a-f]{16}$/);
    expect(manifest.totals.people).toBe(853);
    expect(manifest.totals.searchEntries).toBe(853);
    expect(manifest.totals.families).toBe(trees.arda.stats.families);
  });
});

describe.each(TREE_IDS)("tree %s", (id) => {
  const tree = trees[id];

  it("has matching metadata and stats", () => {
    expect(tree.meta.id).toBe(id);
    expect(tree.stats.people).toBe(Object.keys(tree.people).length);
    expect(tree.stats.families).toBeGreaterThan(0);
    expect(tree.stats.components).toBe(tree.components.length);
    expect(tree.stats.people).toBeGreaterThan(0);
  });

  it("resolves every person reference", () => {
    for (const person of Object.values(tree.people)) {
      for (const key of [...person.parents, ...person.spouses, ...person.children]) {
        expect(tree.people[key], `${person.key} -> ${key}`).toBeDefined();
        expect(key).not.toBe(person.key);
      }
      for (const noteId of person.noteIds) expect(tree.notes[noteId]).toBeDefined();
      for (const url of [person.ardaUrl, person.birthPlaceUrl, person.deathPlaceUrl]) {
        if (!url) continue;
        expect(url).toMatch(/^https:\/\/arda\.ir\//);
        expect(url).not.toContain("/tag/");
      }
    }
  });

  it("places every person exactly once in a generation group", () => {
    const seen: string[] = [];
    for (const component of tree.components) {
      for (const generation of component.generations) {
        for (const group of generation.groups) {
          for (const key of group.childKeys) {
            expect(tree.people[key]).toBeDefined();
            seen.push(key);
          }
          for (const key of group.parentKeys) expect(tree.people[key]).toBeDefined();
        }
      }
    }
    expect(seen.sort()).toEqual(Object.keys(tree.people).sort());
    expect(new Set(seen).size).toBe(seen.length);
  });

  it("has no parentage cycles", () => {
    const colors = new Map<string, 1 | 2>();
    const visit = (key: string): void => {
      if (colors.get(key) === 1) throw new Error(`Cycle at ${key}`);
      if (colors.get(key) === 2) return;
      colors.set(key, 1);
      for (const parent of tree.people[key]?.parents ?? []) visit(parent);
      colors.set(key, 2);
    };
    for (const key of Object.keys(tree.people)) visit(key);
  });

  it("keeps generations consistent with parents", () => {
    const generationOf = new Map<string, number>();
    for (const component of tree.components) {
      for (const generation of component.generations) {
        for (const group of generation.groups) {
          for (const key of group.childKeys) generationOf.set(key, generation.index);
        }
      }
    }
    for (const person of Object.values(tree.people)) {
      if (person.parents.length === 0) continue;
      const parentGeneration = Math.max(
        ...person.parents.map((parent) => generationOf.get(parent) ?? -1),
      );
      expect(generationOf.get(person.key), person.key).toBe(parentGeneration + 1);
    }
  });

  it("has a Persian name for every person", () => {
    for (const person of Object.values(tree.people)) {
      expect(person.nameFa, person.name).toBeTruthy();
    }
  });

  it("has a Persian name for every known place", () => {
    for (const person of Object.values(tree.people)) {
      if (person.birthPlace && person.birthPlace !== "Unknown") {
        expect(person.birthPlaceFa, person.birthPlace).toBeTruthy();
      }
      if (person.deathPlace && person.deathPlace !== "Unknown") {
        expect(person.deathPlaceFa, person.deathPlace).toBeTruthy();
      }
    }
  });

  it("has sane dates", () => {
    for (const person of Object.values(tree.people)) {
      for (const date of [person.birth, person.death]) {
        if (date?.year != null) {
          expect(date.year).toBeGreaterThanOrEqual(0);
          expect(date.year).toBeLessThan(10000);
        }
      }
    }
  });
});

describe("cross-tree consistency", () => {
  it("keeps every individual tree inside the combined tree", () => {
    const combined = new Set(
      Object.values(trees.arda.people).map((person) => foldLatin(person.name)),
    );
    for (const id of TREE_IDS.filter((treeId) => treeId !== "arda")) {
      for (const person of Object.values(trees[id].people)) {
        expect(combined.has(foldLatin(person.name)), `${id}: ${person.name}`).toBe(true);
      }
    }
  });

  it("gives every distinct English name its own Persian name", () => {
    const byPersian = new Map<string, Set<string>>();
    for (const person of Object.values(trees.arda.people)) {
      if (!person.nameFa) continue;
      const names = byPersian.get(person.nameFa) ?? new Set<string>();
      names.add(person.name);
      byPersian.set(person.nameFa, names);
    }
    const clashes = [...byPersian.entries()]
      .filter(([, names]) => names.size > 1)
      .map(([persian, names]) => `${persian}: ${[...names].join(" / ")}`);
    expect(clashes).toEqual([]);
  });

  it("has a valid, unique global search index", () => {
    expect(searchIndex).toHaveLength(853);
    expect(new Set(searchIndex.map((entry) => entry.key)).size).toBe(853);
    for (const entry of searchIndex) {
      expect(TREE_IDS).toContain(entry.tree);
      expect(trees[entry.tree].people[entry.key], `${entry.tree}: ${entry.key}`).toBeDefined();
    }
  });

  it("finds well-known people in the real index, in Latin and Persian", () => {
    const names = (query: string) =>
      searchPeople(searchIndex, query, 9).map((result) => result.person.name);
    expect(names("frodo")).toContain("Frodo Baggins");
    expect(names("فرودو")).toContain("Frodo Baggins");
    expect(names("luthien")).toContain("Lúthien");
    expect(names("لوتین")[0]).toBe("Lúthien");
    expect(names("elrond")).toContain("Elrond");
  });
});
