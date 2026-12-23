# Data sources and method

## Sources

| Source | Used for | License / status |
| --- | --- | --- |
| [Middle-earth Genealogy Project](https://github.com/RobSis/middle-earth-genealogy-project) (GEDCOM 5.5.1) | People, families, names, titles, dates, places | CC BY-SA 4.0 |
| [Arda Encyclopedia](https://arda.ir/) | Persian article links, terminology | Linked only; site content remains with arda.ir |
| Persian name workbook (supplied by the project owner) | Persian spellings in `data/names-fa.json`, the master list | Project data; see `docs/NAMES-FA-REVIEW.md` |
| [Tolkien Gateway](https://tolkiengateway.net/) | Cross-checking dates and disputed parentage | Cited, not copied |
| [The Encyclopedia of Arda](https://www.encyclopedia-of-arda.com/) | Cross-checking dates and disputed parentage | Cited, not copied |

## Build method

1. `scripts/build-data.mjs` parses the vendored GEDCOM files with the small
   reader in `scripts/lib/gedcom.mjs`.
2. Every `HUSB`, `WIFE`, `CHIL`, `FAMC` and `FAMS` reference is resolved. The
   build fails on a dangling reference, a person claimed by two parent families,
   or a parentage cycle.
3. One-way links are reconciled before layout: a child listed in a family but
   missing `FAMC` gets that family as its parent family, and a spouse listed in a
   family but missing `FAMS` gets the matching entry.
4. Generations are the longest path from a parentless ancestor inside each
   connected component. A married-in spouse with no recorded parents is then
   lifted to the spouse's generation and their descendants are settled, so a
   marriage does not put one partner at the top of the tree. Generation rows are
   0-based in the JSON; the UI numbers them from 1.
5. Each person is placed exactly once, in a family group inside a generation.
   A data-integrity test enforces that the union of all groups equals the set of
   people with no duplicates.
6. `scripts/build-arda-links.mjs` downloads the English index of arda.ir and
   matches people conservatively. Only a single plausible article or an exact
   full-name match becomes a link; ambiguous names stay empty. Tag-page hits are
   resolved to the real encyclopedia article through arda.ir's post sitemap, and
   anything that cannot be resolved stays empty instead of pointing at a tag.
   Manual matches go into `data/arda-links.overrides.json`. An optional local
   `data/arda-article-urls.json` snapshot lets `npm run data:links` reuse
   previously fetched article URLs instead of hitting the sitemaps again; it is
   not committed.
7. `scripts/build-data.mjs` adds Persian display names from
   `data/names-fa.json`: an exact name or alias first, then the same key with
   spaces stripped, then the given name of `person.name` (the given-name
   fallback applies to `person.name` only). If the name list has no entry, the
   English name stays visible with a dotted underline rather than an invented
   transliteration.
8. Place links come from `data/arda-place-links.json`, keyed by folded English
   place name. A filled value becomes a link to arda.ir; an empty value leaves
   the place as plain text. There is no “link missing” notice in the interface.

### Link files

`data/arda-links.json` is generated: `npm run data:links`
(`scripts/build-arda-links.mjs`) rewrites it from the arda.ir index.
`data/arda-links.overrides.json` holds hand-written person matches;
`loadCurated` in `scripts/lib/config.mjs` merges them over the generated
`byName` and `byNameAndTitle` maps at load. `data/arda-place-links.json` holds
hand-curated place matches keyed by folded English place name, and an empty
value renders the place as plain text.

## Current coverage

From the vendored data:

- 853 people and 425 families in the combined tree.
- 545 people with a recorded birth year and 421 with a recorded death year.
- 577 people with an Arda Encyclopedia link.
- 33 people with at least one lineage note.

The exact numbers are regenerated on every data build and printed by
`npm run data:build`.

## Dates

GEDCOM dates use six era markers: YT (Years of the Trees), FA (First Age),
SA (Second Age), TA (Third Age), SR (Shire Reckoning) and FoA (Fourth Age).
They are different calendars, so the site never converts or adds them together.
Dates are normalized from GEDCOM (day, month and year are split out; the
original text is kept in `raw`), qualifiers such as `ABT` or `BEF` are reduced
to their first date, and estimated values are marked with “حدود” / “c.”.
Unparsable text is shown as recorded.

## Persian names

`data/names-fa.json` is the master list, imported from a workbook supplied by the project owner. It holds the canonical spellings and the given-name fallbacks for people and places. [NAMES-FA-REVIEW.md](./NAMES-FA-REVIEW.md) tracks coverage; the supplied workbook remains with the project owner. Names are never invented: a missing entry stays in English with a dotted underline.

The supplied translations have been imported into `data/names-fa.json`. The complete bilingual list (people, places, every name part and the terms used on the main page) stays in the workbook supplied externally by the project owner. Edit the `farsi` columns and send the file back to have it imported again.

## Missing or uncertain data

- Some people only have a descriptive name (“3rd Prince of Dol Amroth”).
- Some names belong to several different people; search disambiguates with the
  title and the tree.
- Many families have only one recorded parent. That is a gap in the source, not
  a statement that the other parent did not exist.
- Lineage disagreements are documented in [PARENTAGE-NOTES.md](./PARENTAGE-NOTES.md)
  and surfaced with a note badge on the person card.

## Corrections

Add a researched correction to `data/overrides.json` and explain it in
`docs/PARENTAGE-NOTES.md` or `docs/DATA-SOURCES.md` when it affects lineage or
sources. Add a link to `data/arda-links.overrides.json`. Never
edit the vendored `.ged` files directly: keeping them byte-identical makes the
upstream data recognizable and the build reproducible.
