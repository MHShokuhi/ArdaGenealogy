import {
  dropVowels,
  foldLatin,
  normalizePersian,
  persianSkeleton,
  transliterate,
} from "../../shared/normalize.mjs";
import type { DateValue } from "../types";

export interface SearchablePerson {
  key: string;
  name: string;
  aliases?: string[];
  title?: string | null;
  nation?: string | null;
  nameFa?: string;
  birth?: DateValue | null;
  death?: DateValue | null;
  tree?: string;
}

export interface Ranked<T> {
  person: T;
  score: number;
}

export function latinSkeleton(value: string): string {
  return foldLatin(value).split(" ").map(dropVowels).join(" ");
}

function isPersian(value: string): boolean {
  return /[\u0600-\u06ff]/.test(value);
}

function withinOneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || a.length < 3 || b.length < 3) return false;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < short.length && j < long.length) {
    if (short[i] === long[j]) {
      i++;
      j++;
      continue;
    }
    edits++;
    if (edits > 1) return false;
    if (short.length === long.length) {
      i++;
      j++;
    } else {
      j++;
    }
  }
  return edits + (short.length - i) + (long.length - j) <= 1;
}

function jaroWinkler(a: string, b: string): number {
  /* v8 ignore next -- callers only pass non-empty skeletons */
  if (!a || !b) return 0;
  const range = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1);
  const aMatches = new Array<boolean>(a.length).fill(false);
  const bMatches = new Array<boolean>(b.length).fill(false);
  let matches = 0;
  for (let i = 0; i < a.length; i++) {
    const start = Math.max(0, i - range);
    const end = Math.min(i + range + 1, b.length);
    for (let j = start; j < end; j++) {
      if (bMatches[j] || a[i] !== b[j]) continue;
      aMatches[i] = true;
      bMatches[j] = true;
      matches++;
      break;
    }
  }
  if (matches === 0) return 0;
  let transpositions = 0;
  let k = 0;
  for (let i = 0; i < a.length; i++) {
    if (!aMatches[i]) continue;
    while (!bMatches[k]) k++;
    if (a[i] !== b[k]) transpositions++;
    k++;
  }
  const jaro =
    (matches / a.length + matches / b.length + (matches - transpositions / 2) / matches) / 3;
  let prefix = 0;
  while (prefix < 4 && prefix < a.length && prefix < b.length && a[prefix] === b[prefix]) {
    prefix++;
  }
  return jaro + prefix * 0.1 * (1 - jaro);
}

function latinApprox(value: string): string {
  return transliterate(value).replace(/ /g, "");
}

interface PreparedField {
  persian: string;
  latin: string;
  words: { skeleton: string; folded: string }[];
}

interface PreparedPerson {
  name: PreparedField;
  nameFa: PreparedField;
  aliases: PreparedField[];
  title: PreparedField;
  nation: PreparedField;
  foldedName: string;
}

interface PreparedToken {
  persian: boolean;
  normalized: string;
  skeleton: string;
  approximation: string;
}

function prepareField(value: string | null | undefined): PreparedField {
  const text = value ?? "";
  return {
    persian: normalizePersian(text),
    latin: foldLatin(text),
    words: text
      .split(" ")
      .filter(Boolean)
      .map((word) => ({
        skeleton: persianSkeleton(word) || latinSkeleton(word),
        folded: foldLatin(word) || latinApprox(word),
      })),
  };
}

const preparedPeople = new WeakMap<SearchablePerson, PreparedPerson>();

function preparePerson(person: SearchablePerson): PreparedPerson {
  let prepared = preparedPeople.get(person);
  if (!prepared) {
    const name = prepareField(person.name);
    prepared = {
      name,
      nameFa: prepareField(person.nameFa),
      aliases: (person.aliases ?? []).map(prepareField),
      title: prepareField(person.title),
      nation: prepareField(person.nation),
      foldedName: name.latin,
    };
    preparedPeople.set(person, prepared);
  }
  return prepared;
}

function prepareTokens(query: string): PreparedToken[] {
  return query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((token) => {
      const persian = isPersian(token);
      return {
        persian,
        normalized: persian ? normalizePersian(token) : foldLatin(token),
        skeleton: persian ? persianSkeleton(token) : "",
        approximation: persian ? latinApprox(token) : "",
      };
    })
    .slice(0, 8);
}

function latinTokenScore(field: string, token: string): number {
  if (!field) return 0;
  if (field === token) return 120;
  const words = field.split(" ");
  let best = 0;
  for (const word of words) {
    if (word === token) best = Math.max(best, 100);
    else if (word.startsWith(token)) best = Math.max(best, 75);
    else if (word.includes(token)) best = Math.max(best, 40);
  }
  return best;
}

function persianTokenScore(field: PreparedField, token: PreparedToken, strict = false): number {
  if (!field.persian || !token.normalized) return 0;
  // Literal matches sit above every fuzzy score (the skeleton path maxes out
  // at 140 similarity + 20 bonus): a name one vowel away must not outrank the
  // real one.
  if (field.persian === token.normalized) return 190;
  if (field.persian.includes(token.normalized)) return 170;
  if (!token.skeleton) return 0;

  let best = 0;
  for (const word of field.words) {
    const latin = word.skeleton;
    if (!latin) continue;
    const kind =
      latin === token.skeleton
        ? "exact"
        : latin.startsWith(token.skeleton)
          ? "prefix"
          : token.skeleton.startsWith(latin) && latin.length >= 2
            ? "reverse"
            : withinOneEdit(latin, token.skeleton)
              ? "near"
              : null;
    if (!kind) continue;
    if (strict && kind !== "exact" && kind !== "prefix") continue;
    const similarity = jaroWinkler(token.approximation, word.folded);
    if (kind === "near" && similarity < 0.72) continue;
    const bonus = kind === "exact" ? 20 : kind === "prefix" ? 10 : 0;
    best = Math.max(best, Math.round(similarity * 140) + bonus);
  }
  return best;
}

function tokenScore(person: PreparedPerson, token: PreparedToken): number {
  const score = (field: PreparedField, weight: number, strict = false) => {
    const raw = token.persian
      ? persianTokenScore(field, token, strict)
      : latinTokenScore(field.latin, token.normalized);
    return raw * weight;
  };

  let best = score(person.name, 1);
  best = Math.max(best, score(person.nameFa, 1.2));
  for (const alias of person.aliases) best = Math.max(best, score(alias, 0.9));
  best = Math.max(best, score(person.title, 0.35, true));
  best = Math.max(best, score(person.nation, 0.2, true));
  return best;
}

function scorePrepared(
  person: PreparedPerson,
  tokens: PreparedToken[],
  foldedQuery: string,
): number {
  let total = 0;
  for (const token of tokens) {
    const score = tokenScore(person, token);
    if (score === 0) return 0;
    total += score;
  }
  if (foldedQuery && person.foldedName === foldedQuery) total += 500;
  else if (foldedQuery && person.foldedName.startsWith(foldedQuery)) total += 250;
  return total;
}

export function searchPeople<T extends SearchablePerson>(
  people: readonly T[],
  query: string,
  limit?: number,
): Ranked<T>[] {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const tokens = prepareTokens(trimmed);
  const foldedQuery = foldLatin(trimmed);
  const ranked = people
    .map((person) => {
      const prepared = preparePerson(person);
      return { person, prepared, score: scorePrepared(prepared, tokens, foldedQuery) };
    })
    .filter((result) => result.score > 0)
    .sort(
      (a, b) => b.score - a.score || a.prepared.foldedName.localeCompare(b.prepared.foldedName),
    );
  const selected = limit === undefined ? ranked : ranked.slice(0, limit);
  return selected.map(({ person, score }) => ({ person, score }));
}
