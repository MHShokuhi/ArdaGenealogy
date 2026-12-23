import {
  type DateValue,
  type Manifest,
  type SearchEntry,
  TREE_IDS,
  type TreeData,
  type TreeId,
} from "./types";

const base = import.meta.env.BASE_URL;
const REQUEST_TIMEOUT = 15_000;
const cache = new Map<string, Promise<unknown>>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isString);
}

function isTreeId(value: unknown): value is TreeId {
  return typeof value === "string" && (TREE_IDS as readonly string[]).includes(value);
}

function isNullableString(value: unknown): boolean {
  return value === null || isString(value);
}

function isDateValue(value: unknown): value is DateValue | null {
  return (
    value === null ||
    (isRecord(value) &&
      isNullableString(value.era) &&
      isString(value.raw) &&
      (value.year === null || isNumber(value.year)) &&
      (value.day === null || isNumber(value.day)) &&
      isNullableString(value.month) &&
      typeof value.estimated === "boolean")
  );
}

function isStats(value: unknown): boolean {
  if (!isRecord(value)) return false;
  for (const key of [
    "people",
    "families",
    "components",
    "generations",
    "births",
    "deaths",
    "ardaLinks",
    "notedPeople",
  ]) {
    if (!isNumber(value[key])) return false;
  }
  return isStringArray(value.eras);
}

function isMeta(value: unknown): boolean {
  return (
    isRecord(value) &&
    isTreeId(value.id) &&
    isString(value.fa) &&
    isString(value.en) &&
    isString(value.faDesc) &&
    isString(value.enDesc) &&
    isString(value.theme) &&
    typeof value.combined === "boolean"
  );
}

function parseManifest(value: unknown): Manifest {
  if (
    !isRecord(value) ||
    !isString(value.source) ||
    !isString(value.generatedBy) ||
    !isString(value.dataHash) ||
    !Array.isArray(value.trees) ||
    !isRecord(value.totals) ||
    !isNumber(value.totals.people) ||
    !isNumber(value.totals.families) ||
    !isNumber(value.totals.searchEntries)
  ) {
    throw new Error("Invalid manifest.json");
  }
  for (const tree of value.trees) {
    if (!isMeta(tree) || !isStats((tree as Record<string, unknown>).stats)) {
      throw new Error("Invalid manifest.json: bad tree entry");
    }
  }
  return value as unknown as Manifest;
}

function isPerson(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    isString(value.key) &&
    isTreeId(value.tree) &&
    isString(value.name) &&
    (value.nameFa === undefined || isString(value.nameFa)) &&
    isStringArray(value.aliases) &&
    isNullableString(value.title) &&
    isString(value.sex) &&
    isNullableString(value.nation) &&
    typeof value.unnamed === "boolean" &&
    isDateValue(value.birth) &&
    isDateValue(value.death) &&
    isNullableString(value.birthPlace) &&
    (value.birthPlaceFa === undefined || isString(value.birthPlaceFa)) &&
    (value.birthPlaceUrl === undefined || isString(value.birthPlaceUrl)) &&
    isNullableString(value.deathPlace) &&
    (value.deathPlaceFa === undefined || isString(value.deathPlaceFa)) &&
    (value.deathPlaceUrl === undefined || isString(value.deathPlaceUrl)) &&
    isStringArray(value.parents) &&
    isStringArray(value.spouses) &&
    isStringArray(value.children) &&
    isStringArray(value.noteIds) &&
    isNullableString(value.ardaUrl)
  );
}

function isGroup(value: unknown): boolean {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isNullableString(value.familyKey) &&
    isStringArray(value.parentKeys) &&
    isStringArray(value.childKeys) &&
    typeof value.unknownParents === "boolean"
  );
}

function isComponent(value: unknown): boolean {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.leadKey) &&
    isString(value.fa) &&
    isString(value.en) &&
    isNumber(value.size) &&
    Array.isArray(value.generations) &&
    value.generations.every(
      (generation) =>
        isRecord(generation) &&
        isNumber(generation.index) &&
        Array.isArray(generation.groups) &&
        generation.groups.every(isGroup),
    )
  );
}

function isNote(value: unknown): boolean {
  return (
    isRecord(value) &&
    isString(value.id) &&
    isString(value.fa) &&
    isString(value.en) &&
    Array.isArray(value.sources) &&
    value.sources.every(
      (source) => isRecord(source) && isString(source.label) && isString(source.url),
    )
  );
}

function parseTreeData(value: unknown): TreeData {
  if (
    !isRecord(value) ||
    !isMeta(value.meta) ||
    !isStats(value.stats) ||
    !isRecord(value.notes) ||
    !Object.values(value.notes).every(isNote) ||
    !isRecord(value.people) ||
    !Object.values(value.people).every(isPerson) ||
    !Array.isArray(value.components) ||
    !value.components.every(isComponent)
  ) {
    throw new Error("Invalid tree data");
  }
  return value as unknown as TreeData;
}

function isSearchEntry(value: unknown): boolean {
  return (
    isRecord(value) &&
    isString(value.key) &&
    isTreeId(value.tree) &&
    isString(value.name) &&
    (value.nameFa === undefined || isString(value.nameFa)) &&
    isStringArray(value.aliases) &&
    isNullableString(value.title) &&
    isNullableString(value.nation) &&
    isDateValue(value.birth)
  );
}

function parseSearchIndex(value: unknown): SearchEntry[] {
  if (!Array.isArray(value) || !value.every(isSearchEntry)) {
    throw new Error("Invalid search index");
  }
  return value as SearchEntry[];
}

async function loadJson<T>(path: string, parse: (value: unknown) => T): Promise<T> {
  const cached = cache.get(path);
  if (cached) return cached as Promise<T>;
  const request = fetch(`${base}data/${path}`, {
    signal: AbortSignal.timeout(REQUEST_TIMEOUT),
  }).then(async (response) => {
    if (!response.ok) throw new Error(`Could not load ${path}: ${response.status}`);
    return parse(await response.json());
  });
  cache.set(path, request);
  void request.catch(() => {
    // The cache is only ever replaced by this same path's request.
    /* v8 ignore next -- defensive: the entry always belongs to this request */
    if (cache.get(path) === request) cache.delete(path);
  });
  return request;
}

export function loadManifest(): Promise<Manifest> {
  return loadJson("manifest.json", parseManifest);
}

/**
 * Tree and search-index files change with every build, so pin them to the
 * manifest hash: a deploy cannot mix old and new data.
 */
async function loadVersioned<T>(path: string, parse: (value: unknown) => T): Promise<T> {
  const { dataHash } = await loadManifest();
  return loadJson(`${path}?v=${dataHash}`, parse);
}

export function loadTree(id: TreeId): Promise<TreeData> {
  return loadVersioned(`trees/${id}.json`, parseTreeData);
}

export function loadSearchIndex(): Promise<SearchEntry[]> {
  return loadVersioned("search-index.json", parseSearchIndex);
}
