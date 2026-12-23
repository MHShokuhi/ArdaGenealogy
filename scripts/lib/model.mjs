/**
 * People, families, generations, components and family groups.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { branchOfLead, MAIN_BRANCH, NATION_LABELS } from "../../shared/branch-labels.mjs";
import { foldLatin, slugify } from "../../shared/normalize.mjs";
import { assertArdaUrl, ERA_ORDER, GEDCOM_DIR } from "./config.mjs";
import { parseEvent } from "./dates.mjs";
import { children, childValue, parseGedcom, readNames, xrefId } from "./gedcom.mjs";

/** @typedef {import("./config.mjs").TreeId} TreeId */
/** @typedef {import("./config.mjs").TreeDefinition} TreeDefinition */
/** @typedef {import("./config.mjs").LinksConfig} LinksConfig */
/** @typedef {import("./config.mjs").NotesConfig} NotesConfig */
/** @typedef {import("./config.mjs").PersonOverride} PersonOverride */
/** @typedef {import("./dates.mjs").DateValue} DateValue */
/** @typedef {import("../../shared/contract.mjs").FamilyGroup} FamilyGroup */
/** @typedef {import("../../shared/contract.mjs").Generation} GenerationRow */
/** @typedef {import("../../shared/contract.mjs").TreeMeta} TreeMeta */
/** @typedef {import("../../shared/contract.mjs").TreeStats} TreeStats */
/** @typedef {import("../../shared/contract.mjs").TreeData} TreeData */
/** @typedef {TreeData & { people: Record<string, Person> }} BuiltTreeData */

/**
 * Own-property lookup for plain-object maps keyed by data-derived strings.
 * @template T
 * @param {Record<string, T> | undefined} obj
 * @param {string} key
 * @returns {T | undefined}
 */
function own(obj, key) {
  return obj != null && Object.hasOwn(obj, key) ? obj[key] : undefined;
}

// Lead scoring: a titled person outranks an untitled one, and unnamed people
// only lead when the component has nobody else.
const LEAD_TITLE_BONUS = 5;
const LEAD_UNNAMED_PENALTY = -20;
// A component becomes a nation branch when one nation clearly dominates it
// and that nation has no branch yet.
const NATION_BRANCH_MIN_DOMINANCE = 0.6;
const MAIN_COMPONENT_MIN_SIZE = 20;

/**
 * @typedef {object} BuildInputs
 * @property {LinksConfig} links
 * @property {NotesConfig} notesConfig
 * @property {{people?: Record<string, PersonOverride>}} overridesConfig
 * @property {{names?: Record<string, string>}} namesConfig
 * @property {Record<string, string>} placeLinks
 */

/**
 * A person while building: the shipped contract plus build-only fields.
 * @typedef {import("../../shared/contract.mjs").Person & {
 *   id: string,
 *   identity: string,
 *   parentFamily: string | null,
 *   spouseFamilies: string[],
 *   generation: number,
 *   component: string,
 *   searchTree?: TreeId
 * }} Person
 */

/**
 * @typedef {object} Family
 * @property {string} key
 * @property {string} id
 * @property {string | null} husband
 * @property {string | null} wife
 * @property {string[]} children
 */

/**
 * @typedef {object} Component
 * @property {string[]} memberKeys
 * @property {number} index
 * @property {string} id
 * @property {string} leadKey
 * @property {string} fa
 * @property {string} en
 * @property {number} size
 * @property {GenerationRow[]} generations
 */

/**
 * @typedef {object} Usage
 * @property {Set<string>} links
 * @property {Set<string>} overrides
 * @property {Set<string>} notes
 */

/** @param {TreeId} tree @param {string} id */
function familyKey(tree, id) {
  return `${tree}:f:${id}`;
}

/**
 * First free `base-N` key.
 * @param {string} base
 * @param {Set<string>} usedKeys
 */
function nextFreeKey(base, usedKeys) {
  let suffix = 2;
  while (usedKeys.has(`${base}-${suffix}`)) suffix += 1;
  return `${base}-${suffix}`;
}

/**
 * Strip GEDCOM @ signs from an xref value.
 * @param {string} value
 */
function refId(value) {
  return value.replaceAll("@", "");
}

/**
 * @template T
 * @param {T[]} values
 * @returns {T[]}
 */
function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

/** @param {string} value */
export function sortKey(value) {
  return foldLatin(value);
}

/**
 * @template T
 * @param {Map<string, T>} map
 * @param {string} key
 * @returns {T}
 */
function mustGet(map, key) {
  const value = map.get(key);
  /* v8 ignore next -- guards an internal invariant, not user input */
  if (value === undefined) throw new Error(`Missing entry ${key}`);
  return value;
}

/**
 * Delete fields that only exist while building.
 * @param {object} target
 * @param {string[]} keys
 */
function omit(target, keys) {
  for (const key of keys) Reflect.deleteProperty(target, key);
}

/**
 * Build one tree from a GEDCOM file.
 * @param {TreeDefinition} definition
 * @param {BuildInputs} inputs
 * @param {Usage} usage
 * @param {string} [gedcomDir]
 * @returns {BuiltTreeData}
 */
export function buildTree(definition, inputs, usage, gedcomDir = GEDCOM_DIR) {
  const { links, notesConfig, overridesConfig, namesConfig, placeLinks } = inputs;
  const source = readFileSync(join(gedcomDir, definition.file), "utf8");
  const records = parseGedcom(source);
  // Sort by GEDCOM id so generated keys never depend on record order.
  /** @param {import("./gedcom.mjs").GedcomNode} a @param {import("./gedcom.mjs").GedcomNode} b */
  const byXref = (a, b) =>
    /** @type {string} */ (a.xref).localeCompare(/** @type {string} */ (b.xref), "en");
  const indiRecords = records.filter((record) => record.tag === "INDI").sort(byXref);
  const famRecords = records.filter((record) => record.tag === "FAM").sort(byXref);

  /** @type {Map<string, Person>} */
  const people = new Map();
  const usedKeys = new Set();
  /** @type {Map<string, string>} */
  const keyById = new Map();
  /** @type {Map<string, import("./config.mjs").PersonOverride>} */
  const overridesByKey = new Map();

  for (const record of indiRecords) {
    const id = xrefId(record);
    const nameFields = readNames(record, () => `Unnamed ${id}`);
    const name = nameFields.name;
    let title = nameFields.title;
    const unnamed = nameFields.unnamed;
    const aliases = nameFields.aliases;
    const birthEvent = parseEvent(record, "BIRT");
    const deathEvent = parseEvent(record, "DEAT");
    const sex = childValue(record, "SEX") ?? "U";
    let nation = childValue(record, "NATI") ?? null;
    const famc = childValue(record, "FAMC");
    const fams = unique(children(record, "FAMS").map((item) => item.value));

    const base = `${definition.id}:p:${slugify(name) || id}`;
    let key = base;
    if (usedKeys.has(key)) {
      const titleSlug = title ? slugify(title) : "";
      if (titleSlug && !usedKeys.has(`${base}-${titleSlug}`)) {
        key = `${base}-${titleSlug}`;
      } else {
        key = nextFreeKey(base, usedKeys);
      }
    }
    usedKeys.add(key);
    if (keyById.has(id)) throw new Error(`${definition.file}: duplicate INDI id ${id}`);
    keyById.set(id, key);

    let birth = birthEvent.date;
    let death = deathEvent.date;

    // Overrides correct the source data, so they must land before identity,
    // component labels and link matching read these fields.
    const peopleOverrides = overridesConfig?.people ?? {};
    const overrideNameKey = foldLatin(name);
    const overrideTitleKey = title ? foldLatin(title) : "";
    const overrideTitledKey = `${overrideNameKey}|${overrideTitleKey}`;
    const hasTitledOverride = Object.hasOwn(peopleOverrides, overrideTitledKey);
    const override = hasTitledOverride
      ? peopleOverrides[overrideTitledKey]
      : Object.hasOwn(peopleOverrides, overrideNameKey)
        ? peopleOverrides[overrideNameKey]
        : null;
    if (override) {
      usage.overrides.add(hasTitledOverride ? overrideTitledKey : overrideNameKey);
      if (override.birth !== undefined) birth = override.birth;
      if (override.death !== undefined) death = override.death;
      if (override.title !== undefined) title = override.title;
      if (override.nation !== undefined) nation = override.nation;
    }

    const identity =
      birth?.year != null
        ? `${foldLatin(name)}|b${birth.era ?? ""}${birth.year}`
        : death?.year != null
          ? `${foldLatin(name)}|d${death.era ?? ""}${death.year}`
          : `${foldLatin(name)}|${title ? foldLatin(title) : ""}`;

    people.set(key, {
      key,
      id,
      tree: definition.id,
      identity,
      name,
      aliases,
      title,
      sex,
      nation,
      unnamed,
      birth,
      death,
      birthPlace: birthEvent.place,
      deathPlace: deathEvent.place,
      parentFamily: famc ? familyKey(definition.id, refId(famc)) : null,
      spouseFamilies: fams.map((fam) => familyKey(definition.id, refId(fam))),
      parents: [],
      spouses: [],
      children: [],
      generation: 0,
      component: "",
      noteIds: [],
      ardaUrl: null,
      // Kept until the search index is built, then removed before emitting.
      ...(override?.searchTree === undefined ? {} : { searchTree: override.searchTree }),
    });
    if (override) overridesByKey.set(key, override);
  }

  /** @type {Map<string, Family>} */
  const families = new Map();
  for (const record of famRecords) {
    const id = xrefId(record);
    const key = familyKey(definition.id, id);
    if (families.has(key)) throw new Error(`${definition.file}: duplicate FAM id ${id}`);
    const husbandId = childValue(record, "HUSB");
    const wifeId = childValue(record, "WIFE");
    const childIds = children(record, "CHIL").map((item) => item.value);

    /**
     * @param {string | undefined} rawId
     * @param {string} role
     * @returns {string | null}
     */
    const resolvePerson = (rawId, role) => {
      if (!rawId) return null;
      const key = keyById.get(refId(rawId));
      if (!key) throw new Error(`${definition.file}: ${role} ${rawId} of ${id} is missing`);
      return key;
    };

    families.set(key, {
      key,
      id,
      husband: resolvePerson(husbandId, "HUSB"),
      wife: resolvePerson(wifeId, "WIFE"),
      children: childIds.map((childId) => {
        const resolved = resolvePerson(childId, "CHIL");
        if (resolved === null) throw new Error(`Missing child ${childId || "null"}`);
        return resolved;
      }),
    });
  }

  // Resolve person <-> family relations. FAMC/FAMS are normally present, but
  // some records only point one way, so reconcile both directions here.
  for (const person of people.values()) {
    if (!person.parentFamily) continue;
    const family = families.get(person.parentFamily);
    if (family && !family.children.includes(person.key)) family.children.push(person.key);
  }
  for (const family of families.values()) {
    for (const parentKey of [family.husband, family.wife].filter((key) => key !== null)) {
      const parent = mustGet(people, parentKey);
      if (!parent.spouseFamilies.includes(family.key)) parent.spouseFamilies.push(family.key);
      for (const otherKey of [family.husband, family.wife].filter((key) => key !== null)) {
        if (otherKey !== parentKey) parent.spouses.push(otherKey);
      }
      parent.children.push(...family.children);
    }
    for (const childKey of family.children) {
      const person = mustGet(people, childKey);
      if (!person.parentFamily) {
        person.parentFamily = family.key;
      } else if (person.parentFamily !== family.key) {
        throw new Error(
          `${person.name} is a child of more than one family (${person.parentFamily}, ${family.key})`,
        );
      }
      person.parents.push(...[family.husband, family.wife].filter((key) => key !== null));
    }
  }

  // Persian display names: exact name/alias first, then the given name.
  const persianNames = namesConfig?.names ?? {};
  const persianCompact = Object.fromEntries(
    Object.entries(persianNames).map(([english, persian]) => [
      english.replaceAll(" ", ""),
      persian,
    ]),
  );
  const persianTokens = Object.fromEntries(
    Object.entries(persianNames).filter(([english]) => !english.includes(" ")),
  );
  /**
   * @param {string | null} value
   * @returns {string | undefined}
   */
  const persianPlace = (value) => {
    if (!value) return undefined;
    const key = foldLatin(value);
    for (const candidate of [key, key.replace(/^the /, "")]) {
      const found =
        own(persianNames, candidate) ?? own(persianCompact, candidate.replaceAll(" ", ""));
      if (found) return found;
    }
    return undefined;
  };
  for (const person of people.values()) {
    const keys = [person.name, ...person.aliases].map(foldLatin);
    const exact = keys.map((key) => own(persianNames, key)).find(Boolean);
    const compact = keys.map((key) => own(persianCompact, key.replaceAll(" ", ""))).find(Boolean);
    const given = own(persianTokens, /** @type {string} */ (foldLatin(person.name).split(" ")[0]));
    const persian = exact ?? compact ?? given;
    if (persian) person.nameFa = persian.replace(/(?<=\S)\(([^)]+)\)/g, "\u200c$1");
    const birthPlaceFa = persianPlace(person.birthPlace);
    const deathPlaceFa = persianPlace(person.deathPlace);
    if (birthPlaceFa) person.birthPlaceFa = birthPlaceFa;
    if (deathPlaceFa) person.deathPlaceFa = deathPlaceFa;
    const birthPlaceUrl = person.birthPlace
      ? own(placeLinks, foldLatin(person.birthPlace))
      : undefined;
    const deathPlaceUrl = person.deathPlace
      ? own(placeLinks, foldLatin(person.deathPlace))
      : undefined;
    if (birthPlaceUrl) {
      if (!birthPlaceUrl.startsWith("https://arda.ir/")) {
        throw new Error(`Invalid place link for ${person.birthPlace}: ${birthPlaceUrl}`);
      }
      person.birthPlaceUrl = birthPlaceUrl;
    }
    if (deathPlaceUrl) {
      if (!deathPlaceUrl.startsWith("https://arda.ir/")) {
        throw new Error(`Invalid place link for ${person.deathPlace}: ${deathPlaceUrl}`);
      }
      person.deathPlaceUrl = deathPlaceUrl;
    }
  }

  for (const person of people.values()) {
    person.spouses = unique(person.spouses);
    person.children = unique(person.children);
    person.parents = unique(person.parents);
    person.spouseFamilies = unique(person.spouseFamilies);
    /* v8 ignore next 3 -- guards an internal invariant, not user input */
    if (person.parentFamily && !families.has(person.parentFamily)) {
      throw new Error(`${person.name} points at missing family ${person.parentFamily}`);
    }
    for (const key of person.spouseFamilies) {
      /* v8 ignore next 3 -- guards an internal invariant, not user input */
      if (!families.has(key)) {
        throw new Error(`${person.name} points at missing family ${key}`);
      }
    }
  }

  // Generation = longest path from any parentless ancestor. Cycles are fatal.
  /** @type {Map<string, number>} */
  const generationMemo = new Map();
  /**
   * @param {string} key
   * @param {Set<string>} [stack]
   * @returns {number}
   */
  const generation = (key, stack = new Set()) => {
    const known = generationMemo.get(key);
    if (known !== undefined) return known;
    if (stack.has(key)) {
      const chain = [...stack];
      const cycle = [...chain.slice(chain.indexOf(key)), key];
      const familyKeys = cycle.map((member) => people.get(member)?.parentFamily).filter(Boolean);
      throw new Error(
        `${definition.file}: parentage cycle ${cycle.join(" -> ")} (families: ${familyKeys.join(", ")})`,
      );
    }
    stack.add(key);
    const person = mustGet(people, key);
    let value = 0;
    for (const parentKey of person.parents) {
      value = Math.max(value, generation(parentKey, stack) + 1);
    }
    stack.delete(key);
    generationMemo.set(key, value);
    return value;
  };
  for (const key of people.keys()) generation(key);

  // A person with no recorded parents is a root, but a spouse who married into
  // the line is not its founder. Lift them to the spouse's generation so they
  // do not sit at the top of the page, then settle their descendants.
  /**
   * @param {string} personKey
   * @param {string} spouseKey
   * @returns {boolean} Whether the generation changed.
   */
  const liftToSpouse = (personKey, spouseKey) => {
    if (mustGet(people, personKey).parents.length > 0) return false;
    const spouseGeneration = mustGet(generationMemo, spouseKey);
    if (spouseGeneration <= mustGet(generationMemo, personKey)) return false;
    generationMemo.set(personKey, spouseGeneration);
    return true;
  };
  // Repeat so a chain of parentless marriages converges regardless of the
  // order families appear in the GEDCOM. Values only rise to an existing
  // maximum, so this terminates.
  for (let lifted = true; lifted; ) {
    lifted = false;
    for (const family of families.values()) {
      if (!family.husband || !family.wife) continue;
      if (liftToSpouse(family.husband, family.wife)) lifted = true;
      if (liftToSpouse(family.wife, family.husband)) lifted = true;
    }
  }
  for (let changed = true; changed; ) {
    changed = false;
    for (const family of families.values()) {
      const parentGenerations = [family.husband, family.wife]
        .filter((key) => key !== null)
        .map((key) => mustGet(generationMemo, key));
      if (parentGenerations.length === 0) continue;
      const childGeneration = Math.max(...parentGenerations) + 1;
      for (const childKey of family.children) {
        if (mustGet(generationMemo, childKey) < childGeneration) {
          generationMemo.set(childKey, childGeneration);
          changed = true;
        }
      }
    }
  }

  // Connected components over the person/family graph.
  /** @type {Map<string, Set<string>>} */
  const adjacency = new Map([...people.keys()].map((key) => [key, new Set()]));
  for (const family of families.values()) {
    const members = [family.husband, family.wife, ...family.children].filter((key) => key !== null);
    for (const a of members) {
      for (const b of members) {
        if (a !== b) adjacency.get(a)?.add(b);
      }
    }
  }

  /** @type {Component[]} */
  const components = [];
  const seen = new Set();
  for (const key of people.keys()) {
    if (seen.has(key)) continue;
    const queue = [key];
    const memberKeys = [];
    seen.add(key);
    while (queue.length > 0) {
      const current = /** @type {string} */ (queue.pop());
      memberKeys.push(current);
      for (const next of /** @type {Set<string>} */ (adjacency.get(current))) {
        if (!seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    const minGeneration = Math.min(
      ...memberKeys.map((memberKey) => /** @type {number} */ (generationMemo.get(memberKey))),
    );
    for (const memberKey of memberKeys) {
      const person = mustGet(people, memberKey);
      person.generation = /** @type {number} */ (generationMemo.get(memberKey)) - minGeneration;
    }
    components.push({
      memberKeys,
      index: 0,
      id: "",
      leadKey: "",
      fa: "",
      en: "",
      size: 0,
      generations: [],
    });
  }

  components.sort((a, b) => b.memberKeys.length - a.memberKeys.length);
  components.forEach((component, index) => {
    component.index = index;
    component.id = `c${index + 1}`;
    for (const key of component.memberKeys) mustGet(people, key).component = component.id;
  });

  // Label each component by a prominent member.
  /** @param {string} startKey @returns {number} */
  const descendantCount = (startKey) => {
    const visited = new Set([startKey]);
    const queue = [startKey];
    while (queue.length > 0) {
      const current = /** @type {string} */ (queue.pop());
      for (const childKey of mustGet(people, current).children) {
        if (!visited.has(childKey)) {
          visited.add(childKey);
          queue.push(childKey);
        }
      }
    }
    return visited.size - 1;
  };

  const nationSeen = new Set();
  for (const component of components) {
    const candidates = component.memberKeys
      .map((key) => mustGet(people, key))
      .filter((person) => person.parents.length === 0);
    const ranked = candidates
      .map((person) => ({
        person,
        score:
          descendantCount(person.key) +
          (person.title ? LEAD_TITLE_BONUS : 0) +
          (person.unnamed ? LEAD_UNNAMED_PENALTY : 0),
      }))
      .sort((a, b) => b.score - a.score || a.person.name.localeCompare(b.person.name, "en"));
    const lead = /** @type {{ person: Person }} */ (ranked[0]).person;
    component.leadKey = lead.key;
    /** @type {Map<string, number>} */
    const nationCounts = new Map();
    for (const memberKey of component.memberKeys) {
      const nation = mustGet(people, memberKey).nation ?? "unknown";
      nationCounts.set(nation, (nationCounts.get(nation) ?? 0) + 1);
    }
    const rankedNations = [...nationCounts.entries()].sort((a, b) => b[1] - a[1]);
    const dominant = /** @type {[string, number]} */ (rankedNations[0]);
    const dominantNation = dominant[0];
    const dominantCount = dominant[1];
    const dominantLabel = own(NATION_LABELS, dominantNation);
    const isMain = component.index === 0 && component.memberKeys.length > MAIN_COMPONENT_MIN_SIZE;
    const isNationBranch =
      !isMain &&
      dominantLabel !== undefined &&
      dominantCount / component.memberKeys.length >= NATION_BRANCH_MIN_DOMINANCE &&
      !nationSeen.has(dominantNation);
    if (isNationBranch) nationSeen.add(dominantNation);
    if (isMain) {
      [component.fa, component.en] = MAIN_BRANCH;
    } else if (isNationBranch && dominantLabel) {
      [component.fa, component.en] = dominantLabel;
    } else {
      [component.fa, component.en] = branchOfLead(lead.nameFa ?? lead.name, lead.name);
    }
    component.size = component.memberKeys.length;
  }

  // Generation rows with family groups.
  for (const component of components) {
    /** @type {Map<number, Map<string, string[]>>} */
    const generations = new Map();
    for (const memberKey of component.memberKeys) {
      const person = mustGet(people, memberKey);
      const row = generations.get(person.generation) ?? new Map();
      const groupKey = person.parentFamily ?? "roots";
      const group = row.get(groupKey) ?? [];
      group.push(memberKey);
      row.set(groupKey, group);
      generations.set(person.generation, row);
    }

    component.generations = [...generations.entries()]
      .sort(([a], [b]) => a - b)
      .map(([index, row]) => {
        const groups = [...row.entries()].map(([groupKey, childKeys]) => {
          const family =
            groupKey === "roots" ? null : /** @type {Family} */ (families.get(groupKey));
          const parentKeys = family
            ? [family.husband, family.wife].filter((key) => key !== null)
            : [];
          return {
            id: `${component.id}:g${index}:${groupKey}`,
            familyKey: family?.key ?? null,
            parentKeys,
            childKeys: childKeys.sort((a, b) =>
              sortKey(mustGet(people, a).name).localeCompare(
                sortKey(mustGet(people, b).name),
                "en",
              ),
            ),
            unknownParents: Boolean(family && parentKeys.length === 0),
          };
        });
        // Roots have no parent name, so they sort last.
        /** @param {FamilyGroup} group */
        const groupSortKey = (group) =>
          group.familyKey === null
            ? "\uffff"
            : sortKey(group.parentKeys.map((key) => mustGet(people, key).name).join(" "));
        groups.sort((a, b) => groupSortKey(a).localeCompare(groupSortKey(b), "en"));
        return { index, groups };
      });
  }

  // Attach external links and notes.
  const noteMatchers = notesConfig.notes ?? [];
  for (const person of people.values()) {
    const nameKey = foldLatin(person.name);
    const titleKey = person.title ? foldLatin(person.title) : "";
    const titledKey = `${nameKey}|${titleKey}`;
    const titledLink = Object.hasOwn(links.byNameAndTitle, titledKey)
      ? links.byNameAndTitle[titledKey]
      : undefined;
    const namedLink = Object.hasOwn(links.byName, nameKey) ? links.byName[nameKey] : undefined;
    if (titledLink != null) usage.links.add(`byNameAndTitle:${nameKey}|${titleKey}`);
    else if (namedLink != null) usage.links.add(`byName:${nameKey}`);
    person.ardaUrl = titledLink ?? namedLink ?? null;

    for (const note of noteMatchers) {
      const names = (note.match?.names ?? []).map(foldLatin);
      const titles = (note.match?.titles ?? []).map(foldLatin);
      if (names.length > 0 && !names.includes(nameKey)) continue;
      if (titles.length > 0 && !titles.includes(titleKey)) continue;
      if (names.length === 0 && titles.length === 0) continue;
      person.noteIds.push(note.id);
    }

    // Display-only override fields that must not affect identity or matching.
    const override = overridesByKey.get(person.key);
    if (override) {
      if (override.ardaUrl !== undefined) person.ardaUrl = override.ardaUrl;
      if (override.nameFa !== undefined) person.nameFa = override.nameFa;
      for (const noteId of override.noteIds ?? []) person.noteIds.push(noteId);
    }
    assertArdaUrl(person.ardaUrl, person.name);
    person.noteIds = unique(person.noteIds);
  }

  // Structural notes that the GEDCOM itself cannot express.
  for (const family of families.values()) {
    if (family.children.length > 0 && !family.husband && !family.wife) {
      for (const childKey of family.children) {
        mustGet(people, childKey).noteIds.push("unknown-parents");
      }
    }
  }
  const knownNotes = new Set(["unknown-parents", "unnamed-person"]);
  for (const note of notesConfig.notes ?? []) knownNotes.add(note.id);
  for (const person of people.values()) {
    if (person.unnamed) person.noteIds.push("unnamed-person");
    person.noteIds = unique(person.noteIds);
    for (const noteId of person.noteIds) {
      if (!knownNotes.has(noteId)) {
        throw new Error(`${person.name} references unknown note id ${noteId}`);
      }
      usage.notes.add(noteId);
    }
  }

  // Fields used only by later build stages. `identity` and `searchTree` are
  // kept for the search index and removed in emit.mjs before writing.
  for (const person of people.values()) {
    omit(person, ["id", "parentFamily", "spouseFamilies", "generation", "component"]);
  }

  const eras = unique(
    [...people.values()]
      .flatMap((person) => [person.birth?.era, person.death?.era])
      .filter((era) => era !== null && era !== undefined),
  ).sort((a, b) => ERA_ORDER.indexOf(a) - ERA_ORDER.indexOf(b));

  /** @type {TreeStats} */
  const stats = {
    people: people.size,
    families: families.size,
    components: components.length,
    generations: Math.max(0, ...components.map((component) => component.generations.length)),
    births: [...people.values()].filter((person) => person.birth?.year != null).length,
    deaths: [...people.values()].filter((person) => person.death?.year != null).length,
    ardaLinks: [...people.values()].filter((person) => person.ardaUrl).length,
    notedPeople: [...people.values()].filter((person) => person.noteIds.length > 0).length,
    eras,
  };

  return {
    meta: {
      id: definition.id,
      fa: definition.fa,
      en: definition.en,
      faDesc: definition.faDesc,
      enDesc: definition.enDesc,
      theme: definition.theme,
      combined: Boolean(definition.combined),
    },
    stats,
    notes: Object.fromEntries(
      (notesConfig.notes ?? []).map((note) => [
        note.id,
        { id: note.id, fa: note.fa, en: note.en, sources: note.sources ?? [] },
      ]),
    ),
    people: Object.fromEntries([...people.entries()].sort(([a], [b]) => a.localeCompare(b, "en"))),
    components: components.map((component) => ({
      id: component.id,
      leadKey: component.leadKey,
      fa: component.fa,
      en: component.en,
      size: component.size,
      generations: component.generations,
    })),
  };
}
