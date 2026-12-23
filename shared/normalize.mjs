const SPECIAL_LATIN = new Map([
  ["ð", "d"],
  ["Ð", "D"],
  ["þ", "th"],
  ["Þ", "Th"],
  ["æ", "ae"],
  ["Æ", "Ae"],
  ["œ", "oe"],
  ["Œ", "Oe"],
  ["ø", "o"],
  ["Ø", "O"],
  ["ł", "l"],
  ["Ł", "L"],
  ["ß", "ss"],
  ["đ", "d"],
  ["Đ", "D"],
  ["ı", "i"],
]);

/**
 * Fold a Latin-script string to a search-friendly ASCII skeleton.
 *
 * @param {string} value
 * @returns {string}
 */
export function foldLatin(value) {
  let out = "";
  for (const char of value) out += SPECIAL_LATIN.get(char) ?? char;
  return out
    .normalize("NFD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/['’ʼ`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * Turn a display name into a URL-safe slug.
 *
 * @param {string} value
 * @returns {string}
 */
export function slugify(value) {
  return foldLatin(value).replace(/\s+/g, "-");
}

/**
 * Clean a GEDCOM NAME value: unwrap surnames, remove wiki markup and noise.
 *
 * @param {string} raw
 * @returns {string}
 */
export function cleanGedcomName(raw) {
  let value = raw
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, first, second) => second || first)
    .replace(/\s*\/\s*/g, " ")
    .replace(/[“”„]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^['"]+|['"]+$/g, "")
    .trim();

  if (value.startsWith("?")) {
    value = value.replace(/^\?\s*/, "").trim();
    value = value.replace(/^\((.+)\)$/, "$1").trim();
  }

  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1).trim();
  }

  return value;
}

/**
 * Normalize Persian text for matching: unify letters, drop diacritics and ZWNJ.
 *
 * @param {string} value
 * @returns {string}
 */
export function normalizePersian(value) {
  return value
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[ۀة]/g, "ه")
    .replace(/[أإآا]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ی")
    .replace(/[\u064B-\u065F\u0670\u200c\u200d]/g, "")
    .replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)))
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Single Persian-to-Latin letter table, shared by the consonant skeleton
 * below and by the search approximation in src/lib/search.ts.
 * Skeleton matching drops vowels afterwards; the approximation keeps them.
 */
export const PERSIAN_LATIN = new Map([
  ["ا", "a"],
  ["ب", "b"],
  ["پ", "p"],
  ["ت", "t"],
  ["ث", "s"],
  ["ج", "j"],
  ["چ", "ch"],
  ["ح", "h"],
  ["خ", "kh"],
  ["د", "d"],
  ["ذ", "z"],
  ["ر", "r"],
  ["ز", "z"],
  ["ژ", "zh"],
  ["س", "s"],
  ["ش", "sh"],
  ["ص", "s"],
  ["ض", "z"],
  ["ط", "t"],
  ["ظ", "z"],
  ["ع", ""],
  ["غ", "gh"],
  ["ف", "f"],
  ["ق", "gh"],
  ["ک", "k"],
  ["گ", "g"],
  ["ل", "l"],
  ["م", "m"],
  ["ن", "n"],
  ["و", "u"],
  ["ه", "h"],
  ["ی", "i"],
]);

/**
 * Latin transliteration of Persian text, keeping vowels and word breaks.
 *
 * @param {string} value
 * @returns {string}
 */
export function transliterate(value) {
  let latin = "";
  for (const char of normalizePersian(value)) {
    if (char === " ") {
      latin += " ";
      continue;
    }
    latin += PERSIAN_LATIN.get(char) ?? "";
  }
  return latin.replace(/\s+/g, " ").trim();
}

/**
 * Drop Latin vowels from a transliteration. Persian orthography writes long
 * vowels inconsistently, while consonants survive transliteration well.
 *
 * @param {string} value
 * @returns {string}
 */
export function dropVowels(value) {
  return value.replace(/[aeiouy]+/g, "");
}

/**
 * Approximate Latin consonant skeleton of a Persian transliteration.
 *
 * @param {string} value
 * @returns {string}
 */
export function persianSkeleton(value) {
  return dropVowels(transliterate(value));
}
