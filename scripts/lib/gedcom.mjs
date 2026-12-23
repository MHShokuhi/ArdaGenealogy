/**
 * Minimal, strict-enough GEDCOM 5.5.1 reader.
 *
 * The library is deliberately small: the project only needs the subset used by
 * the Middle-Earth Genealogy Project files (INDI, FAM, NAME, BIRT, DEAT, ...).
 */
import { cleanGedcomName } from "../../shared/normalize.mjs";

const LINE_RE = /^(\d+)\s+(?:(@[^@]+@)\s+)?([A-Za-z0-9_]+)(?:\s(.*))?$/;

/**
 * @typedef {object} GedcomNode
 * @property {string} tag
 * @property {string} value
 * @property {string | null} xref
 * @property {GedcomNode[]} children
 */

/**
 * Primary display name, remaining aliases, title and unnamed flag of a person
 * record. Shared by the data model and the Arda link matcher so the two cannot
 * disagree about who a record is.
 *
 * @param {GedcomNode} record
 * @param {(record: GedcomNode) => string} [fallback]
 * @returns {{ name: string, aliases: string[], title: string | null, unnamed: boolean }}
 */
export function readNames(record, fallback = () => "") {
  const names = [
    ...new Set(
      children(record, "NAME")
        .map((name) => cleanGedcomName(name.value))
        .filter(Boolean),
    ),
  ];
  const title = childValue(record, "TITL") ?? null;
  const primaryWasUnknown = /^\s*\?/.test(children(record, "NAME")[0]?.value ?? "");
  const [first = "", ...rest] = names;
  // A "?" NAME is cleaned to "", so `first` is either a real name or missing.
  const name = first || title || fallback(record);
  return {
    name,
    aliases: rest.filter((alias) => alias !== name),
    title,
    unnamed: primaryWasUnknown || first === "",
  };
}

/**
 * Parse a GEDCOM document into level-0 records.
 *
 * @param {string} source
 * @returns {GedcomNode[]}
 */
export function parseGedcom(source) {
  const text = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  /** @type {GedcomNode[]} */
  const records = [];
  /** @type {{ level: number, node: GedcomNode }[]} */
  const stack = [];

  for (const [index, rawLine] of text.split("\n").entries()) {
    const line = rawLine.trimEnd();
    if (line.trim() === "") continue;

    const match = LINE_RE.exec(line);
    if (!match) {
      throw new Error(`Invalid GEDCOM line ${index + 1}: ${JSON.stringify(rawLine)}`);
    }

    const level = Number(match[1]);
    /** @type {GedcomNode} */
    const node = {
      tag: /** @type {string} */ (match[3]),
      value: (match[4] ?? "").trim(),
      xref: match[2] ?? null,
      children: [],
    };

    let top = stack.at(-1);
    while (top && top.level >= level) {
      stack.pop();
      top = stack.at(-1);
    }

    if (level === 0) {
      records.push(node);
    } else {
      const parent = stack.at(-1);
      if (!parent) {
        throw new Error(
          `GEDCOM line ${index + 1} has no level-0 parent: ${JSON.stringify(rawLine)}`,
        );
      }
      parent.node.children.push(node);
    }

    stack.push({ level, node });
  }

  return records;
}

/**
 * First child with a tag.
 *
 * @param {GedcomNode | undefined} node
 * @param {string} tag
 * @returns {GedcomNode | undefined}
 */
export function child(node, tag) {
  return node?.children.find((item) => item.tag === tag);
}

/**
 * All children with a tag.
 *
 * @param {GedcomNode | undefined} node
 * @param {string} tag
 * @returns {GedcomNode[]}
 */
export function children(node, tag) {
  return node?.children.filter((item) => item.tag === tag) ?? [];
}

/**
 * Value of the first child with a tag.
 *
 * @param {GedcomNode | undefined} node
 * @param {string} tag
 * @returns {string | undefined}
 */
export function childValue(node, tag) {
  return child(node, tag)?.value || undefined;
}

/**
 * Record id without the GEDCOM @ signs.
 *
 * @param {GedcomNode} node
 * @returns {string}
 */
export function xrefId(node) {
  return (node.xref ?? "").replaceAll("@", "");
}
