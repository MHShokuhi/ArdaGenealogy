/**
 * Paths, tree definitions, curated inputs and the constants shared by the
 * build pipeline.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const GEDCOM_DIR = join(ROOT, "data", "gedcom");
export const OUT_DIR = join(ROOT, "public", "data");

/** @typedef {import("../../shared/contract.mjs").TreeId} TreeId */

/**
 * @typedef {object} TreeDefinition
 * @property {TreeId} id
 * @property {string} file
 * @property {string} fa
 * @property {string} en
 * @property {string} faDesc
 * @property {string} enDesc
 * @property {string} theme
 * @property {boolean} [combined]
 * @property {number} [searchRank] Preference when an identity exists in several trees; lower wins.
 */

/**
 * Five people-groups plus the combined Arda tree. The combined tree is last so
 * the home page can place it alone on the second desktop row.
 * @type {TreeDefinition[]}
 */
export const TREES = [
  {
    id: "eldar",
    file: "eldar.ged",
    fa: "الف‌ها",
    en: "Elves",
    faDesc: "از کوئی‌وینن تا دوریات، گوندولین و لیندون: دودمان اِلدار و نیم‌اِلف‌ها",
    enDesc: "From Cuiviénen to Doriath, Gondolin and Lindon: the Eldar and half-elven lines",
    theme: "eldar",
    searchRank: 1,
  },
  {
    id: "atanatari",
    file: "atanatari.ged",
    fa: "نیاکان آدم‌ها",
    en: "Fathers of Men",
    faDesc: "سه خاندان اِداین: بِئور، هادور و هالِت، نخستین آدم‌های بلریاند",
    enDesc: "The Three Houses of the Edain: Bëor, Hador and Haleth, the first Men of Beleriand",
    theme: "atanatari",
    searchRank: 2,
  },
  {
    id: "atani",
    file: "atani.ged",
    fa: "آدم‌ها",
    en: "Men",
    faDesc: "دونه‌داین، گوندور، آرنور، روهان و آدمیان دوران دوم و سوم",
    enDesc: "Dúnedain, Gondor, Arnor, Rohan and the men of the Second and Third Ages",
    theme: "atani",
    searchRank: 3,
  },
  {
    id: "casari",
    file: "casari.ged",
    fa: "دورف‌ها",
    en: "Dwarves",
    faDesc: "دودمان دورین و دیگر خاندان‌های دورف، از خزد-دوم تا تنها کوه",
    enDesc: "Durin's line and the other Dwarf houses, from Khazad-dûm to the Lonely Mountain",
    theme: "casari",
    searchRank: 4,
  },
  {
    id: "periandi",
    file: "periandi.ged",
    fa: "هابیت‌ها",
    en: "Hobbits",
    faDesc: "خاندان‌های بگینز، توک، برندی‌باک، گمجی و دیگر خانواده‌های شایر",
    enDesc: "Baggins, Took, Brandybuck, Gamgee and the rest of the Shire families",
    theme: "periandi",
    searchRank: 5,
  },
  {
    id: "arda",
    file: "arda.ged",
    fa: "آردا",
    en: "Arda",
    faDesc: "همه‌چیز در یک جا: الف‌ها، آدم‌ها، دورف‌ها و هابیت‌ها",
    enDesc: "Everything combined: Elves, Men, Dwarves and Hobbits",
    theme: "arda",
    combined: true,
  },
];

export { ERA_ORDER } from "../../shared/eras.mjs";

/**
 * @typedef {object} NoteSource
 * @property {string} label
 * @property {string} url
 */

/**
 * @typedef {object} NoteDefinition
 * @property {string} id
 * @property {string} fa
 * @property {string} en
 * @property {{names?: string[], titles?: string[]}} [match]
 * @property {NoteSource[]} [sources]
 */

/**
 * @typedef {object} NotesConfig
 * @property {NoteDefinition[]} [notes]
 */

/**
 * @typedef {object} LinksConfig
 * @property {Record<string, string>} byNameAndTitle
 * @property {Record<string, string>} byName
 */

/**
 * @typedef {object} PersonOverride
 * @property {import("./dates.mjs").DateValue | null} [birth]
 * @property {import("./dates.mjs").DateValue | null} [death]
 * @property {string} [title]
 * @property {string | null} [nation]
 * @property {TreeId} [searchTree] Tree a global search result for this person opens.
 * @property {string | null} [ardaUrl]
 * @property {string} [nameFa]
 * @property {string[]} [noteIds]
 */

/**
 * @typedef {object} CuratedData
 * @property {LinksConfig} links
 * @property {{people?: Record<string, PersonOverride>}} overridesConfig
 * @property {NotesConfig} notesConfig
 * @property {{names?: Record<string, string>}} namesConfig
 * @property {{places?: Record<string, string>}} placeLinksConfig
 * @property {LinksConfig} linkOverrides
 */

/**
 * Curated inputs are committed to the repo: a missing or broken file is a bug,
 * not an optional feature.
 * @param {string} file
 * @param {string} shape
 * @param {string} [root]
 * @returns {unknown}
 */
export function readJson(file, shape, root = ROOT) {
  const path = join(root, "data", file);
  if (!existsSync(path)) {
    throw new Error(`Missing curated data file data/${file} (expected ${shape})`);
  }
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    // JSON.parse only throws Error instances; the string fallback is defensive.
    /* v8 ignore next */
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Invalid JSON in data/${file} (expected ${shape}): ${message}`);
  }
}

const ARDA_LINK_PREFIX = "https://arda.ir/";

const NOTE_SOURCE_HOSTS = new Set([
  "arda.ir",
  "www.arda.ir",
  "tolkiengateway.net",
  "www.tolkiengateway.net",
  "encyclopedia-of-arda.com",
  "www.encyclopedia-of-arda.com",
]);

/**
 * @param {string | null | undefined} url
 * @param {string} label
 */
export function assertArdaUrl(url, label) {
  if (!url) return;
  if (!url.startsWith(ARDA_LINK_PREFIX)) {
    throw new Error(`Invalid Arda link for ${label}: ${url}`);
  }
  if (url.includes("/tag/")) {
    throw new Error(`Tag page instead of an article for ${label}: ${url}`);
  }
}

/** @param {NotesConfig} notesConfig */
export function assertNoteSourceUrls(notesConfig) {
  for (const note of notesConfig.notes ?? []) {
    for (const source of note.sources ?? []) {
      const url = (() => {
        try {
          return new URL(source.url);
        } catch {
          return null;
        }
      })();
      if (!url) throw new Error(`Invalid source URL for note ${note.id}: ${source.url}`);
      if (url.protocol !== "https:" || !NOTE_SOURCE_HOSTS.has(url.hostname)) {
        throw new Error(`Untrusted source URL for note ${note.id}: ${source.url}`);
      }
    }
  }
}

/** @param {unknown} value @returns {value is Record<string, unknown>} */
function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** @param {unknown} value @returns {value is Record<string, string>} */
function isStringRecord(value) {
  return isPlainObject(value) && Object.values(value).every((item) => typeof item === "string");
}

/**
 * @param {boolean} condition
 * @param {string} file
 * @param {string} shape
 */
function assertShape(condition, file, shape) {
  if (!condition) throw new Error(`Invalid structure in data/${file} (expected ${shape})`);
}

/**
 * @typedef {object} CuratedSchema
 * @property {string} shape Expected structure, used in error messages.
 * @property {(value: unknown, file: string) => unknown} validate
 */

/** @param {unknown} value @param {string} file */
function validateLinks(value, file) {
  assertShape(
    isPlainObject(value) && isStringRecord(value.byNameAndTitle) && isStringRecord(value.byName),
    file,
    "{ byNameAndTitle, byName }",
  );
  return value;
}

/** @param {unknown} value @param {string} file */
function validateOverrides(value, file) {
  assertShape(
    isPlainObject(value) && (value.people === undefined || isPlainObject(value.people)),
    file,
    "{ people }",
  );
  const people = /** @type {{people?: Record<string, unknown>}} */ (value).people;
  for (const [name, override] of Object.entries(people ?? {})) {
    assertShape(isPlainObject(override), file, `people["${name}"] to be an object`);
    const searchTree = /** @type {Record<string, unknown>} */ (override).searchTree;
    if (searchTree === undefined) continue;
    assertShape(
      typeof searchTree === "string" && TREES.some((tree) => tree.id === searchTree),
      file,
      `people["${name}"].searchTree to be a tree id (${TREES.map((tree) => tree.id).join(", ")})`,
    );
  }
  return value;
}

/** @param {unknown} value @param {string} file */
function validateNotes(value, file) {
  assertShape(isPlainObject(value) && Array.isArray(value.notes), file, "{ notes: [] }");
  assertNoteSourceUrls(/** @type {NotesConfig} */ (value));
  return value;
}

/** @param {unknown} value @param {string} file */
function validateNames(value, file) {
  assertShape(
    isPlainObject(value) && (value.names === undefined || isStringRecord(value.names)),
    file,
    "{ names }",
  );
  return value;
}

/** @param {unknown} value @param {string} file */
function validatePlaces(value, file) {
  assertShape(
    isPlainObject(value) && (value.places === undefined || isStringRecord(value.places)),
    file,
    "{ places }",
  );
  return value;
}

/**
 * The curated inputs, declared once: loading, validation and the data hash
 * all derive from this map.
 * @type {Record<string, CuratedSchema>}
 */
const CURATED_SCHEMA = {
  "arda-links.json": { shape: "{ byNameAndTitle, byName }", validate: validateLinks },
  "overrides.json": { shape: "{ people }", validate: validateOverrides },
  "notes.json": { shape: "{ notes: [] }", validate: validateNotes },
  "names-fa.json": { shape: "{ names }", validate: validateNames },
  "arda-place-links.json": { shape: "{ places }", validate: validatePlaces },
  "arda-links.overrides.json": {
    shape: "{ byNameAndTitle, byName }",
    validate: validateLinks,
  },
};

export const CURATED_DATA_FILES = Object.keys(CURATED_SCHEMA);

/**
 * Read and merge the six curated files.
 * @param {string} [root]
 * @returns {CuratedData}
 */
export function loadCurated(root = ROOT) {
  /** @type {Record<string, unknown>} */
  const parsed = {};
  for (const [file, schema] of Object.entries(CURATED_SCHEMA)) {
    parsed[file] = schema.validate(readJson(file, schema.shape, root), file);
  }

  const linksConfig = /** @type {LinksConfig} */ (parsed["arda-links.json"]);
  const overridesConfig = /** @type {{people?: Record<string, PersonOverride>}} */ (
    parsed["overrides.json"]
  );
  const notesConfig = /** @type {NotesConfig} */ (parsed["notes.json"]);
  const namesConfig = /** @type {{names?: Record<string, string>}} */ (parsed["names-fa.json"]);
  const placeLinksConfig = /** @type {{places?: Record<string, string>}} */ (
    parsed["arda-place-links.json"]
  );
  const linkOverrides = /** @type {LinksConfig} */ (parsed["arda-links.overrides.json"]);
  const links = {
    byNameAndTitle: { ...linksConfig.byNameAndTitle, ...linkOverrides.byNameAndTitle },
    byName: { ...linksConfig.byName, ...linkOverrides.byName },
  };
  return { links, overridesConfig, notesConfig, namesConfig, placeLinksConfig, linkOverrides };
}
