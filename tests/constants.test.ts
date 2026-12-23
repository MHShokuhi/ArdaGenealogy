import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TREES } from "../scripts/lib/config.mjs";
import { TREE_IDS } from "../src/types";

const root = process.cwd();

describe("duplicated constants", () => {
  it("keeps the TreeId union in sync with the build tree list", () => {
    expect(TREES.map((tree) => tree.id)).toEqual([...TREE_IDS]);
  });

  it("keeps the locale storage key in sync with the pre-paint script", () => {
    const key = "arda-genealogy.language";
    expect(readFileSync(join(root, "src/lib/prefs.ts"), "utf8")).toContain(key);
    expect(readFileSync(join(root, "public/locale-init.js"), "utf8")).toContain(key);
  });
});
