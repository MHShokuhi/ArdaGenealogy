import type { Manifest, SearchEntry, TreeData } from "../src/types";

/**
 * Small hand-written validator for the generated JSON. It checks the shape of
 * the public contract and a few structural invariants, without a runtime
 * dependency.
 */

function fail(message: string): never {
  throw new Error(message);
}

function object(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    fail(`${label}: expected an object`);
  }
  return value as Record<string, unknown>;
}

function string(value: unknown, label: string): string {
  if (typeof value !== "string") fail(`${label}: expected a string`);
  return value;
}

function number(value: unknown, label: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) fail(`${label}: expected a number`);
  return value;
}

function array(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) fail(`${label}: expected an array`);
  return value;
}

export function validateManifest(value: unknown): Manifest {
  const manifest = object(value, "manifest");
  string(manifest.source, "manifest.source");
  string(manifest.generatedBy, "manifest.generatedBy");
  const hash = string(manifest.dataHash, "manifest.dataHash");
  if (!/^[0-9a-f]{16}$/.test(hash)) fail("manifest.dataHash: expected 16 lowercase hex chars");

  const ids = new Set<string>();
  for (const [index, entry] of array(manifest.trees, "manifest.trees").entries()) {
    const tree = object(entry, `manifest.trees[${index}]`);
    const id = string(tree.id, `manifest.trees[${index}].id`);
    if (ids.has(id)) fail(`manifest.trees: duplicate tree id ${id}`);
    ids.add(id);
    string(tree.fa, `manifest.trees[${index}].fa`);
    string(tree.en, `manifest.trees[${index}].en`);
    object(tree.stats, `manifest.trees[${index}].stats`);
  }

  const totals = object(manifest.totals, "manifest.totals");
  number(totals.people, "manifest.totals.people");
  number(totals.families, "manifest.totals.families");
  number(totals.searchEntries, "manifest.totals.searchEntries");
  return value as Manifest;
}

export function validateTree(value: unknown, expectedId: string): TreeData {
  const tree = object(value, `tree ${expectedId}`);
  const meta = object(tree.meta, `${expectedId}.meta`);
  const id = string(meta.id, `${expectedId}.meta.id`);
  if (id !== expectedId) fail(`${expectedId}.meta.id: expected ${expectedId}, got ${id}`);
  object(tree.stats, `${expectedId}.stats`);
  const notes = object(tree.notes, `${expectedId}.notes`);
  for (const [noteId, note] of Object.entries(notes)) {
    const definition = object(note, `${expectedId}.notes[${noteId}]`);
    if (string(definition.id, `${expectedId}.notes[${noteId}].id`) !== noteId) {
      fail(`${expectedId}.notes[${noteId}]: id does not match its key`);
    }
    string(definition.fa, `${expectedId}.notes[${noteId}].fa`);
    string(definition.en, `${expectedId}.notes[${noteId}].en`);
    array(definition.sources, `${expectedId}.notes[${noteId}].sources`);
  }

  const people = object(tree.people, `${expectedId}.people`);
  for (const [key, entry] of Object.entries(people)) {
    const person = object(entry, `${expectedId}.people[${key}]`);
    if (string(person.key, `${expectedId}.people[${key}].key`) !== key) {
      fail(`${expectedId}.people[${key}]: key field does not match the object key`);
    }
    string(person.name, `${expectedId}.people[${key}].name`);
    string(person.tree, `${expectedId}.people[${key}].tree`);
    for (const field of ["aliases", "parents", "spouses", "children", "noteIds"] as const) {
      for (const ref of array(person[field], `${expectedId}.people[${key}].${field}`)) {
        string(ref, `${expectedId}.people[${key}].${field}[]`);
      }
    }
    for (const field of ["parents", "spouses", "children"] as const) {
      for (const ref of person[field] as string[]) {
        if (!(ref in people)) fail(`${expectedId}.people[${key}].${field}: missing ${ref}`);
      }
    }
    for (const noteId of person.noteIds as string[]) {
      if (!(noteId in notes)) fail(`${expectedId}.people[${key}].noteIds: missing note ${noteId}`);
    }
  }

  const groupIds = new Set<string>();
  const placed = new Set<string>();
  for (const [componentIndex, entry] of array(
    tree.components,
    `${expectedId}.components`,
  ).entries()) {
    const component = object(entry, `${expectedId}.components[${componentIndex}]`);
    string(component.id, `${expectedId}.components[${componentIndex}].id`);
    if (
      !(string(component.leadKey, `${expectedId}.components[${componentIndex}].leadKey`) in people)
    ) {
      fail(`${expectedId}.components[${componentIndex}].leadKey: unknown person`);
    }
    let lastGeneration = -1;
    for (const rawGeneration of array(
      component.generations,
      `${expectedId}.components[${componentIndex}].generations`,
    )) {
      const generation = object(
        rawGeneration,
        `${expectedId}.components[${componentIndex}].generation`,
      );
      const generationIndex = number(generation.index, "generation.index");
      if (generationIndex <= lastGeneration) {
        fail(`${expectedId}.components[${componentIndex}]: generations are not sorted`);
      }
      lastGeneration = generationIndex;
      for (const rawGroup of array(generation.groups, "generation.groups")) {
        const group = object(rawGroup, "group");
        const groupId = string(group.id, "group.id");
        if (groupIds.has(groupId)) fail(`duplicate group id ${groupId}`);
        groupIds.add(groupId);
        for (const ref of [
          ...array(group.parentKeys, `${groupId}.parentKeys`),
          ...array(group.childKeys, `${groupId}.childKeys`),
        ]) {
          const personKey = string(ref, `${groupId}: person reference`);
          if (!(personKey in people)) fail(`${groupId}: missing person ${personKey}`);
        }
        for (const personKey of group.childKeys as string[]) {
          if (placed.has(personKey)) fail(`person ${personKey} is placed in more than one group`);
          placed.add(personKey);
        }
      }
    }
  }
  if (placed.size !== Object.keys(people).length) {
    fail(`${expectedId}: ${Object.keys(people).length - placed.size} people are not placed`);
  }
  return value as TreeData;
}

export function validateSearchIndex(
  value: unknown,
  trees: Record<string, TreeData>,
): SearchEntry[] {
  const keys = new Set<string>();
  for (const [index, entry] of array(value, "search-index").entries()) {
    const item = object(entry, `search-index[${index}]`);
    const key = string(item.key, `search-index[${index}].key`);
    const treeId = string(item.tree, `search-index[${index}].tree`);
    string(item.name, `search-index[${index}].name`);
    if (keys.has(key)) fail(`search-index: duplicate key ${key}`);
    keys.add(key);
    const tree = trees[treeId];
    if (!tree) fail(`search-index[${index}]: unknown tree ${treeId}`);
    if (!(key in tree.people)) fail(`search-index[${index}]: ${treeId} has no person ${key}`);
  }
  return value as SearchEntry[];
}
