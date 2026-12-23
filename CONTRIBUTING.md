# Contributing

Thanks for helping. This project mixes code and carefully sourced lore, so the
rules are slightly different for each.

## Setup

```bash
npm install
npm run dev
```

Before opening a pull request:

```bash
npm run check
npm run test:e2e   # first run: npx playwright install chromium
```

## Code

- TypeScript, strict mode, no UI framework.
- Style is enforced by Biome: `npm run lint:fix`.
- Keep the DOM accessible: labels, `aria-expanded`, keyboard paths, focus
  states. The Playwright suite runs axe on the main pages.
- Add a unit test for pure logic and a DOM or Playwright test for interaction.

## Data corrections

Do **not** edit `data/gedcom/*.ged`. They are vendored source files and staying
byte-identical keeps the build reproducible.

Use the curated files instead:

- `data/overrides.json` for a researched date, title, nation, name or search-tree
  correction.
- `data/notes.json` for a lineage disagreement or a structural note. Give the
  note an `id`, Persian and English text, `match.names` (folded display names)
  and/or `match.titles`, and source URLs. A note with neither `match.names` nor
  `match.titles` attaches only through `noteIds` in `data/overrides.json` or
  built-in structural rules. Source URLs must be `https` on `arda.ir`,
  `tolkiengateway.net` or `encyclopedia-of-arda.com` (with or without `www.`).
- `data/arda-links.overrides.json` for an Arda Encyclopedia link that the
  automatic matcher could not resolve. Keys are folded names with spaces, for
  example `"frodo baggins"` or `"boromir|steward of gondor"`.
- `data/names-fa.json` for Persian spellings. It is the master list imported
  from the spreadsheet supplied by the project owner; update
  `docs/NAMES-FA-REVIEW.md` when the coverage changes.
- `data/arda-place-links.json` for Arda Encyclopedia links on place names. An
  empty value renders the place as plain text, with no notice.

Then:

```bash
npm run data:build
npm test
```

Explain the change in `docs/PARENTAGE-NOTES.md` or `docs/DATA-SOURCES.md` when it
affects lineage or sources.

## Branches and releases

- Work on a feature branch and open a pull request into `main`. `main` is the
  default, protected branch; direct pushes are not used.
- One topic per pull request.

Repository setup after creating the GitHub repo (one-time): create the `bug`
and `data` labels used by the issue templates — GitHub silently drops labels
that do not exist — and confirm branch protection on `main`.

Releases are tag-driven:

1. Bump `version` in `package.json` and `CITATION.cff`, set `version` and
   `date-released` there to match, and add a dated `## [X.Y.Z]` section to
   `CHANGELOG.md`.
2. Tag the release commit as `vX.Y.Z` and push the tag.
3. `.github/workflows/release.yml` verifies the tag matches `package.json`
   and creates a GitHub Release with generated notes.

## Pull requests

- Say what changed, why, and which sources or tests support it.
- Include screenshots for visible layout changes.
- Keep Persian and English copy in sync (`src/i18n.ts` has a key-parity test).
- Do not commit `dist/`, `public/data/`, coverage or test reports.

## Commit messages

Short imperative subjects are enough: `fix: keep combined card on one row`.
Conventional prefixes (`feat:`, `fix:`, `docs:`, `test:`, `chore:`) are welcome
but not required.

## License of contributions

Code contributions are accepted under MITNC-1.0. Data contributions are
accepted under CC BY-SA 4.0, the same license as the genealogy data.
