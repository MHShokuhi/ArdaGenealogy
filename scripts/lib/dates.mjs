/**
 * GEDCOM date parsing and era handling.
 */
import { child, childValue } from "./gedcom.mjs";

/** @typedef {import("../../shared/contract.mjs").DateValue} DateValue */

/**
 * GEDCOM months are commonly upper-case (JAN, SEP); the UI expects the
 * canonical three-letter title case used by the translation keys.
 * @param {string} value
 * @returns {string}
 */
function canonicalMonth(value) {
  return `${value.slice(0, 1).toUpperCase()}${value.slice(1, 3).toLowerCase()}`;
}

/**
 * @param {string | undefined} value
 * @returns {DateValue | null}
 */
export function parseDate(value) {
  if (!value) return null;
  const original = value.trim();
  const estimated = /^(est|c\.|ca\.|about|abt)(?=\s|$)/i.test(original);
  // GEDCOM 5.5.1 date qualifiers: strip the prefix, keep `raw` intact, and
  // reduce ranges to their first date so at least a year survives.
  let raw = original.replace(/^(abt|est|c\.|ca\.|about|bef|aft|from|to)(?=\s|$)\s*/i, "").trim();
  const firstOfRange = raw.replace(/^bet(?=\s|$)\s*/i, "").split(/\s+and\s+/i)[0];
  raw = /** @type {string} */ (firstOfRange).replace(/\s+to\s+.*$/i, "").trim();

  const dayMonth = raw.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d+)$/);
  if (dayMonth) {
    return {
      era: null,
      raw: original,
      year: Number(dayMonth[3]),
      day: Number(dayMonth[1]),
      month: canonicalMonth(/** @type {string} */ (dayMonth[2])),
      estimated,
    };
  }

  const yearOnly = raw.match(/^(\d+)$/);
  if (yearOnly) {
    return {
      era: null,
      raw: original,
      year: Number(yearOnly[1]),
      day: null,
      month: null,
      estimated,
    };
  }

  return {
    era: null,
    raw: original,
    year: null,
    day: null,
    month: null,
    estimated,
  };
}

/**
 * @param {import("./gedcom.mjs").GedcomNode | undefined} record
 * @param {string} eventTag
 * @returns {{date: DateValue | null, place: string | null}}
 */
export function parseEvent(record, eventTag) {
  const event = child(record, eventTag);
  if (!event) return { date: null, place: null };
  const parsed = parseDate(childValue(event, "DATE"));
  const rawEra = childValue(event, "TYPE")?.toUpperCase() ?? null;
  const era = rawEra === "FOA" ? "FoA" : rawEra;
  if (parsed) parsed.era = era;
  return { date: parsed, place: childValue(event, "PLAC") ?? null };
}
