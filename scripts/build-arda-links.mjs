/**
 * Match genealogy people to Arda Encyclopedia (arda.ir) entries; tag slugs
 * are resolved to real article URLs.
 *
 * The English alphabetical index is a flat list of English labels with stable
 * slugs. Matching is deliberately conservative: an ambiguous name gets no link
 * rather than a wrong one. Manual corrections belong in
 * data/arda-links.overrides.json.
 */
import { existsSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { foldLatin } from "../shared/normalize.mjs";
import { parseGedcom, readNames } from "./lib/gedcom.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const INDEX_URL = "https://arda.ir/english-alphabetical-index/";
const SITEMAP_URL = "https://arda.ir/wp-sitemap.xml";
const GEDCOM = join(ROOT, "data", "gedcom", "arda.ged");
const OUTPUT = join(ROOT, "data", "arda-links.json");

/**
 * @param {string} url
 * @returns {Promise<string>}
 */
async function fetchText(url, attempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetch(url, {
        headers: {
          "user-agent": "ArdaGenealogy (+https://github.com/MHShokuhi/ArdaGenealogy)",
        },
        signal: AbortSignal.timeout(45_000),
      });
      if (!response.ok) throw new Error(`Could not fetch ${url}: ${response.status}`);
      return await response.text();
    } catch (error) {
      lastError = error;
      // Parallel sitemap fetches are sometimes dropped by the host; back off and retry.
      if (attempt < attempts) {
        await new Promise((resolve) => setTimeout(resolve, 1_000 * attempt));
      }
    }
  }
  const cause =
    lastError instanceof Error && lastError.cause instanceof Error
      ? ` (${lastError.cause.message})`
      : "";
  const message = lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(`Could not fetch ${url} after ${attempts} attempts: ${message}${cause}`);
}

/**
 * Real article URLs, keyed by the last path segment. Tag pages are indexes,
 * not the encyclopedia entries people expect, so links are only kept when the
 * matching article exists. The few exceptions live in the overrides file.
 */
/**
 * Article URLs keyed by their last path segment, warning instead of silently
 * dropping an entry when two articles share a slug.
 * @param {string[]} urls
 */
function indexArticles(urls) {
  /** @type {Map<string, string>} */
  const articles = new Map();
  for (const url of urls) {
    const path = url.replace(/\/$/, "").split("/").at(-1);
    if (!path || url.includes("/tag/")) continue;
    const existing = articles.get(path);
    if (existing !== undefined) {
      if (existing !== url) {
        console.warn(`arda.ir slug collision for "${path}": keeping ${existing}, ignoring ${url}`);
      }
      continue;
    }
    articles.set(path, url);
  }
  return articles;
}

async function fetchArticlePaths() {
  // A snapshot lets the link table be regenerated without hitting every
  // sitemap again. It is optional and not committed.
  const snapshot = join(ROOT, "data", "arda-article-urls.json");
  if (existsSync(snapshot)) {
    const ageDays = (Date.now() - statSync(snapshot).mtimeMs) / 86_400_000;
    if (ageDays > 30) {
      console.warn(
        `arda-article-urls.json is ${Math.round(ageDays)} days old; delete it to refetch the sitemaps.`,
      );
    }
    const urls = /** @type {string[]} */ (JSON.parse(readFileSync(snapshot, "utf8")));
    return indexArticles(urls);
  }

  const index = await fetchText(SITEMAP_URL);
  const sitemaps = [...index.matchAll(/<loc>(https:\/\/arda\.ir\/[^<]*post-sitemap[^<]*)<\/loc>/g)]
    .map((match) => match[1])
    .filter((url) => url !== undefined);
  if (sitemaps.length === 0) throw new Error("No post sitemaps found on arda.ir");
  // Fetch in parallel: one slow sitemap should not add its timeout to the rest.
  const results = await Promise.allSettled(sitemaps.map((sitemap) => fetchText(sitemap)));
  const failed = results.flatMap((result, index) =>
    result.status === "rejected" ? [sitemaps[index]] : [],
  );
  if (failed.length > 0) {
    // A partial fetch would silently truncate the link table.
    throw new Error(
      `Could not fetch ${failed.length}/${sitemaps.length} sitemaps: ${failed.join(", ")}`,
    );
  }
  const urls = [];
  for (const result of results) {
    if (result.status !== "fulfilled") continue;
    for (const match of result.value.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      if (match[1]) urls.push(match[1]);
    }
  }
  const articles = indexArticles(urls);
  if (articles.size === 0) throw new Error("Could not read any article URLs from arda.ir");
  return articles;
}

/** @param {string} html */
export function decodeEntities(html) {
  return (
    html
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#0?39;|&apos;/g, "'")
      .replace(/&#x([\da-f]+);/gi, (_, code) => {
        const value = Number.parseInt(code, 16);
        return value >= 0 && value <= 0x10ffff ? String.fromCodePoint(value) : "\uFFFD";
      })
      .replace(/&#(\d+);/g, (_, code) => {
        const value = Number(code);
        return value >= 0 && value <= 0x10ffff ? String.fromCodePoint(value) : "\uFFFD";
      })
      // &amp; last, so "&amp;lt;" decodes once to "&lt;" and not all the way to "<".
      .replace(/&amp;/g, "&")
  );
}

/** @param {string} html */
export function parseIndex(html) {
  /** @type {Map<string, {slug: string, text: string, foldedText: string, url: string, base: string}>} */
  const entries = new Map();
  const anchor = /<a[^>]+href="https:\/\/arda\.ir\/([^"#?]+)\/?"[^>]*>([\s\S]*?)<\/a>/g;
  for (const match of html.matchAll(anchor)) {
    const slug = (match[1] ?? "").replace(/\/$/, "");
    let rawText = match[2] ?? "";
    // Apply removeHtmlTags repeatedly to prevent re-creation of tags
    // (e.g., "<scrip<script>t>" becomes "<script>" after one pass)
    let previous;
    do {
      previous = rawText;
      rawText = rawText.replace(/<[^>]*>/g, "");
    } while (rawText !== previous);
    const text = decodeEntities(rawText).replace(/\s+/g, " ").trim();
    if (!slug || entries.has(slug)) continue;
    entries.set(slug, {
      slug,
      text,
      foldedText: foldLatin(text),
      url: `https://arda.ir/${slug}/`,
      base: slug.replace(/^tag\//, ""),
    });
  }
  return [...entries.values()];
}

/** @param {ReturnType<typeof parseGedcom>[number]} record */
export function readPerson(record) {
  const { name, aliases, title, unnamed } = readNames(record);
  return { name, aliases, title: title ?? "", unnamed };
}

/**
 * Conservative matcher: a link is only returned when the person is the sole
 * plausible hit, or when the full name (not just the first name) is exact.
 *
 * @param {{name: string, aliases: string[], title: string}} person
 * @param {ReturnType<typeof parseIndex>} entries
 * @param {Map<string, number>} nameCounts
 */
export function matchPerson(person, entries, nameCounts) {
  const name = foldLatin(person.name);
  if (!name) return null;
  const first = name.split(" ")[0];
  const numeral = person.name.match(/\b(I|II|III|IV|V|VI|VII|VIII|IX|X)$/)?.[1]?.toLowerCase();
  const nameCount = nameCounts.get(name) ?? 1;

  const nameMatches = entries.filter((entry) => {
    return (
      entry.base === first ||
      entry.base.startsWith(`${first}-`) ||
      entry.foldedText === name ||
      entry.foldedText.startsWith(`${name} `)
    );
  });
  if (nameMatches.length === 0) return null;

  const fullExact = nameMatches.filter((entry) => entry.base === name || entry.foldedText === name);
  if (
    fullExact.length === 1 &&
    fullExact[0] &&
    (name.includes(" ") || nameMatches.length === 1 || nameCount === 1)
  ) {
    return fullExact[0];
  }

  if (numeral) {
    const numbered = nameMatches.filter((entry) => entry.base.endsWith(`-${numeral}`));
    if (numbered.length === 1) return numbered[0];
  }

  if (nameMatches.length === 1) {
    const candidate = nameMatches[0];
    if (!candidate) return null;
    if (nameCount > 1) {
      // A shared name needs its parenthetical epithet to be reflected in the
      // article slug, otherwise the link would point at a namesake.
      const descriptor = person.aliases
        .join(" ")
        .match(/\(([^)]+)\)/)?.[1]
        ?.replace(/^the\s+/i, "");
      const descriptorTokens = foldLatin(descriptor ?? "")
        .split(" ")
        .filter((token) => token.length > 2);
      if (
        descriptorTokens.length > 0 &&
        !descriptorTokens.some((token) => candidate.base.split("-").includes(token))
      ) {
        return null;
      }
    }
    return candidate;
  }
  return null;
}

async function main() {
  const entries = parseIndex(await fetchText(INDEX_URL));
  if (entries.length < 1000) throw new Error(`Index looks too small: ${entries.length} entries`);
  const articles = await fetchArticlePaths();

  const records = parseGedcom(readFileSync(GEDCOM, "utf8")).filter(
    (record) => record.tag === "INDI",
  );
  const people = records.map(readPerson).filter((person) => person.name);
  /** @type {Map<string, number>} */
  const nameCounts = new Map();
  for (const person of people) {
    const key = foldLatin(person.name);
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
  }
  /** @type {Array<ReturnType<typeof readPerson> & {url: string, slug: string}>} */
  const matches = [];
  for (const person of people) {
    const match = matchPerson(person, entries, nameCounts);
    if (!match) continue;
    const article = articles.get(match.base);
    if (!article) continue;
    matches.push({ ...person, url: article, slug: match.base });
  }

  /** @type {Record<string, string>} */
  const byNameAndTitle = {};
  /** @type {Map<string, Set<string>>} */
  const nameToUrls = new Map();
  for (const match of matches) {
    const nameKey = foldLatin(match.name);
    const titleKey = foldLatin(match.title);
    byNameAndTitle[`${nameKey}|${titleKey}`] = match.url;
    if (!nameToUrls.has(nameKey)) nameToUrls.set(nameKey, new Set());
    nameToUrls.get(nameKey)?.add(match.url);
  }
  /** @type {Record<string, string>} */
  const byName = {};
  for (const [name, urls] of nameToUrls) {
    const [url] = urls;
    if (urls.size === 1 && url) byName[name] = url;
  }

  const matchedNames = new Set(matches.map((match) => match.name));
  const unmatchedNames = [
    ...new Set(
      people.filter((person) => !matchedNames.has(person.name)).map((person) => person.name),
    ),
  ].sort((a, b) => foldLatin(a).localeCompare(foldLatin(b), "en"));

  const tempOutput = `${OUTPUT}.tmp`;
  writeFileSync(
    tempOutput,
    `${JSON.stringify(
      {
        source: INDEX_URL,
        generatedBy: "scripts/build-arda-links.mjs",
        indexSize: entries.length,
        stats: {
          people: people.length,
          matched: matches.length,
          byName: Object.keys(byName).length,
          unmatched: unmatchedNames.length,
          articles: articles.size,
        },
        byNameAndTitle,
        byName,
        unmatchedNames,
        matches: matches
          .map(({ name, title, url, slug }) => ({ name, title, url, slug }))
          .sort((a, b) => foldLatin(a.name).localeCompare(foldLatin(b.name))),
      },
      null,
      2,
    )}\n`,
  );
  // Swap only a complete file into place; an interrupted run must not corrupt
  // the committed link table that every build reads.
  renameSync(tempOutput, OUTPUT);

  console.log(
    `Arda links: ${matches.length}/${people.length} people matched, ${Object.keys(byName).length} unambiguous names, ${unmatchedNames.length} unmatched.`,
  );
}

if (import.meta.main) await main();
