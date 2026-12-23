/**
 * Tree, search-index and manifest writers plus the data hash.
 */
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { CURATED_DATA_FILES, GEDCOM_DIR, loadCurated, OUT_DIR, ROOT, TREES } from "./config.mjs";
import { buildTree, sortKey } from "./model.mjs";

/** @typedef {import("./config.mjs").TreeId} TreeId */
/** @typedef {import("./model.mjs").BuiltTreeData} TreeData */
/** @typedef {import("../../shared/contract.mjs").SearchEntry} SearchEntry */

/**
 * Hash every build input so a deploy can never mix old and new data.
 * Includes the build code itself: a code change that alters labels or
 * sorting must bust the data cache too, not just data changes.
 */
export function dataHash() {
  const hash = createHash("sha256");
  for (const tree of TREES) hash.update(readFileSync(join(GEDCOM_DIR, tree.file)));
  for (const file of CURATED_DATA_FILES) hash.update(readFileSync(join(ROOT, "data", file)));
  const scriptFiles = [
    join(ROOT, "scripts", "build-data.mjs"),
    ...readdirSync(join(ROOT, "scripts", "lib"))
      .filter((file) => file.endsWith(".mjs"))
      .sort()
      .map((file) => join(ROOT, "scripts", "lib", file)),
    ...readdirSync(join(ROOT, "shared"))
      .filter((file) => file.endsWith(".mjs"))
      .sort()
      .map((file) => join(ROOT, "shared", file)),
  ];
  for (const file of scriptFiles) hash.update(readFileSync(file));
  return hash.digest("hex").slice(0, 16);
}

/**
 * Global search index, deduplicated across trees. An identity keeps the entries
 * from the first non-combined tree in `TREES` order that contains it; the
 * combined Arda tree (preference 99) only wins when no other tree has it. A
 * person's `searchTree` override wins over that order. Expects build-time
 * `identity` and `searchTree` fields, so call it before `runBuild` strips them.
 * @param {TreeData[]} built
 * @returns {SearchEntry[]}
 */
export function buildSearchIndex(built) {
  // Search preference is explicit, so reordering TREES (the home layout) does
  // not change which tree a search result opens.
  const preference = new Map(TREES.map((tree) => [tree.id, tree.combined ? 99 : tree.searchRank]));
  // A per-person `searchTree` override in overrides.json wins over tree order,
  // so a character who appears in several trees opens where they belong.
  /** @type {Map<string, Set<string>>} */
  const preferredTrees = new Map();
  /** @type {Map<string, SearchEntry[]>} */
  const byIdentity = new Map();
  for (const tree of built) {
    for (const person of Object.values(tree.people)) {
      if (person.searchTree) {
        const trees = preferredTrees.get(person.identity) ?? new Set();
        trees.add(person.searchTree);
        preferredTrees.set(person.identity, trees);
      }
      /** @type {SearchEntry} */
      const entry = {
        key: person.key,
        tree: tree.meta.id,
        name: person.name,
        ...(person.nameFa === undefined ? {} : { nameFa: person.nameFa }),
        aliases: person.aliases,
        title: person.title,
        nation: person.nation,
        birth: person.birth,
      };
      const entries = byIdentity.get(person.identity) ?? [];
      entries.push(entry);
      byIdentity.set(person.identity, entries);
    }
  }
  let collisions = 0;
  const collisionExamples = [];
  for (const [identity, entries] of byIdentity) {
    /** @type {Map<TreeId, number>} */
    const perTree = new Map();
    for (const entry of entries) perTree.set(entry.tree, (perTree.get(entry.tree) ?? 0) + 1);
    for (const [tree, count] of perTree) {
      if (count < 2) continue;
      collisions += count - 1;
      if (collisionExamples.length < 3) collisionExamples.push(`${tree}:${identity}`);
    }
  }
  const searchIndex = [...byIdentity.entries()]
    .flatMap(([identity, entries]) => {
      const preferred = preferredTrees.get(identity);
      const pool = preferred ? entries.filter((entry) => preferred.has(entry.tree)) : entries;
      const candidates = pool.length > 0 ? pool : entries;
      const best = Math.min(...candidates.map((entry) => preference.get(entry.tree) ?? 50));
      return candidates.filter((entry) => (preference.get(entry.tree) ?? 50) === best);
    })
    .sort((a, b) => sortKey(a.name).localeCompare(sortKey(b.name), "en"));
  if (collisions > 0) {
    console.warn(
      `  search index: ${collisions} identity collisions inside a tree (e.g. ${collisionExamples.join(", ")})`,
    );
  }
  return searchIndex;
}

/**
 * Curated keys that match nothing are almost always typos, so they fail the
 * build instead of scrolling past in a CI log.
 * @param {string} label
 * @param {Iterable<string>} configured
 * @param {Set<string>} used
 */
export function assertMatched(label, configured, used) {
  const unmatched = [...configured].filter((key) => !used.has(key));
  if (unmatched.length === 0) return;
  const examples = unmatched.slice(0, 3).join(", ");
  throw new Error(
    `${label}: ${unmatched.length} unmatched (${examples}${unmatched.length > 3 ? ", ..." : ""})`,
  );
}

/**
 * @param {string} outDir
 * @param {TreeData[]} built
 * @param {SearchEntry[]} searchIndex
 */
export function writeData(outDir, built, searchIndex) {
  mkdirSync(join(outDir, "trees"), { recursive: true });
  writeFileSync(join(outDir, "search-index.json"), JSON.stringify(searchIndex));
  for (const tree of built) {
    writeFileSync(join(outDir, "trees", `${tree.meta.id}.json`), JSON.stringify(tree));
  }

  const combined = built.find((tree) => tree.meta.combined);
  const manifest = {
    source: "RobSis/middle-earth-genealogy-project (GEDCOM 5.5.1, CC BY-SA 4.0)",
    generatedBy: "scripts/build-data.mjs",
    dataHash: dataHash(),
    trees: built.map((tree) => ({ ...tree.meta, stats: tree.stats })),
    totals: {
      people: combined?.stats.people ?? searchIndex.length,
      families: combined?.stats.families ?? 0,
      searchEntries: searchIndex.length,
    },
  };
  writeFileSync(join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2));
}

/**
 * @param {TreeData[]} built
 * @param {SearchEntry[]} searchIndex
 */
function printSummary(built, searchIndex) {
  console.log("Built ArdaGenealogy data:");
  for (const tree of built) {
    console.log(
      `  ${tree.meta.id.padEnd(10)} people=${String(tree.stats.people).padStart(3)} families=${String(tree.stats.families).padStart(3)} births=${String(tree.stats.births).padStart(3)} deaths=${String(tree.stats.deaths).padStart(3)} components=${String(tree.stats.components).padStart(2)} links=${String(tree.stats.ardaLinks).padStart(3)} notes=${tree.stats.notedPeople}`,
    );
  }
  console.log(`  search index: ${searchIndex.length} entries`);
}

/**
 * Run the whole pipeline and write the JSON.
 * @param {{outDir?: string}} [options]
 */
export function runBuild(options = {}) {
  /* v8 ignore next -- the CLI always uses the default output directory */
  const outDir = options.outDir ?? OUT_DIR;
  const curated = loadCurated();

  /** @type {import("./model.mjs").Usage} */
  const usage = { links: new Set(), overrides: new Set(), notes: new Set() };
  /* v8 ignore next -- optional curated keys are always present in the shipped files */
  const inputs = { ...curated, placeLinks: curated.placeLinksConfig.places ?? {} };
  const built = TREES.map((definition) => buildTree(definition, inputs, usage));

  assertMatched(
    "link override keys",
    [
      ...Object.keys(curated.linkOverrides.byNameAndTitle).map((key) => `byNameAndTitle:${key}`),
      ...Object.keys(curated.linkOverrides.byName).map((key) => `byName:${key}`),
    ],
    usage.links,
  );
  assertMatched(
    "override keys",
    /* v8 ignore next -- people is always present in overrides.json */
    Object.keys(curated.overridesConfig.people ?? {}),
    usage.overrides,
  );
  assertMatched(
    "note ids",
    /* v8 ignore next -- notes is always present in notes.json */
    (curated.notesConfig.notes ?? []).map((note) => note.id),
    usage.notes,
  );

  const searchIndex = buildSearchIndex(built);
  // identity and searchTree are build-time fields only.
  for (const tree of built) {
    for (const person of Object.values(tree.people)) {
      Reflect.deleteProperty(person, "identity");
      Reflect.deleteProperty(person, "searchTree");
    }
  }

  // Write next to the output first: a failure mid-write must not destroy the
  // previous, valid data. The old output is moved aside, not deleted, until the
  // new one is in place.
  const tmpDir = `${outDir}.tmp`;
  const oldDir = `${outDir}.old`;
  rmSync(tmpDir, { recursive: true, force: true });
  rmSync(oldDir, { recursive: true, force: true });
  mkdirSync(join(tmpDir, "trees"), { recursive: true });
  writeData(tmpDir, built, searchIndex);
  if (existsSync(outDir)) renameSync(outDir, oldDir);
  try {
    renameSync(tmpDir, outDir);
  } catch (error) {
    // Restore the previous output if the swap fails (e.g. a Windows file lock).
    if (existsSync(oldDir)) renameSync(oldDir, outDir);
    throw error;
  }
  rmSync(oldDir, { recursive: true, force: true });
  printSummary(built, searchIndex);
  return { built, searchIndex };
}
