# Arda Genealogy · شجره‌نامهٔ آردا

[![CI](https://github.com/MHShokuhi/ArdaGenealogy/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/MHShokuhi/ArdaGenealogy/actions/workflows/ci.yml)
[![Code license: MITNC-1.0](https://img.shields.io/badge/code-MITNC--1.0-414d74)](./LICENSE)
[![Data license: CC BY-SA 4.0](https://img.shields.io/badge/data-CC%20BY--SA%204.0-9a7129)](./LICENSE-DATA)
[![Built with Vite](https://img.shields.io/badge/built%20with-Vite%20%2B%20TypeScript-6d4a6b)](https://vite.dev/)

A bilingual (Persian first, English second) static genealogy explorer for
J.R.R. Tolkien's legendarium. Six trees, search that jumps to a person,
collapsible branches, dates, notes, and links to the Arda Encyclopedia.

نسخهٔ فارسی کوتاه: شش شجره‌نامه از مردم آردا (الف‌ها، آدم‌ها، نیاکان آدم‌ها،
دورف‌ها، هابیت‌ها و شجره‌نامهٔ کامل آردا)، دوزبانه، قابل جست‌وجو و انتشار
روی میزبان‌های ایستا.

## What is here

- **Six trees** built from the Middle-earth Genealogy Project's GEDCOM files:
  Elves, Fathers of Men, Men, Dwarves, Hobbits, and the combined tree of Arda.
- **Global and scoped search.** The home page searches every tree; a tree page
  searches only itself. Names are matched with or without accents, through
  aliases and titles, and through a rough Persian-to-Latin transliteration.
- **Generation explorer.** Every person appears exactly once, grouped by
  generation and by parent family. Branches, generations and person cards fold
  away; reset reopens everything and returns to the top of the genealogy.
- **Two languages.** Persian is the default and the document runs RTL; English
  switches the direction and the interface copy. Character names use the
  supplied Persian name list where available, with the English original kept
  as a secondary line; missing spellings stay visibly marked instead of being
  guessed.
- **Source-aware data.** Birth and death years are shown when the source has
  them. Arda Encyclopedia links are added only when the match is unambiguous;
  otherwise the card keeps a visible placeholder. Lineage disagreements carry a
  note badge and an explanation in [docs/PARENTAGE-NOTES.md](./docs/PARENTAGE-NOTES.md).
- **Nothing to run on a server.** The build is a static `dist/` folder.

## Quick start

Requirements: Node 26+ and npm.

```bash
npm install
npm run dev
```

`npm run dev` regenerates the JSON from the vendored GEDCOM files and starts
Vite. Open the printed local URL.

## Scripts

| Script                  | What it does                                              |
| ----------------------- | --------------------------------------------------------- |
| `npm run dev`           | Build data, start Vite                                    |
| `npm run build`         | Build data, typecheck, emit `dist/`                       |
| `npm run preview`       | Preview the production build                              |
| `npm run data:build`    | Parse GEDCOM into `public/data/`                          |
| `npm run data:links`    | Refresh the arda.ir name index (network required)         |
| `npm test`              | Vitest unit, data-integrity and DOM tests                 |
| `npm run test:coverage` | Vitest with V8 coverage                                   |
| `npm run test:e2e`      | Playwright end-to-end tests (Chromium; needs a build)     |
| `npm run typecheck`     | `tsc --noEmit` for app/tests and `tsconfig.scripts.json`  |
| `npm run lint`          | Biome lint and format check                               |
| `npm run lint:fix`      | Apply Biome fixes                                         |
| `npm run check`         | Lint, typecheck, tests with coverage and production build |

The first Playwright run needs a browser:

```bash
npx playwright install chromium
```

## Data pipeline

```
data/gedcom/arda.ged ──► scripts/build-arda-links.mjs (`data:links`) ──► data/arda-links.json
data/gedcom/*.ged + data/{arda-links, arda-links.overrides, arda-place-links, names-fa, notes, overrides}.json
                     ──► scripts/build-data.mjs ──► public/data/trees/*.json
                                                ├─► public/data/search-index.json
                                                └─► public/data/manifest.json
```

The build resolves every person/family reference and fails on a dangling link
or a parentage cycle. It also reconciles one-way GEDCOM links (`CHIL` without
`FAMC`, and a parent listed in a family without `FAMS`) before generating
generations.

Generated files are not committed; `npm run dev`, `npm test` and
`npm run build` recreate them.

## Deployment

The build is a static `dist/` folder. Deployment-specific values are
environment variables, not source edits:

```bash
VITE_SITE_URL=https://your-domain.example
VITE_REPO_URL=https://github.com/you/your-fork
```

Copy `.env.example` to `.env` for local development, or set the values as build
variables in GitHub Actions / Cloudflare Pages.

GitHub Pages needs no variables: `deploy.yml` derives the site URL, repository
link and base path from the repository, so a fork deploys to
`https://<user>.github.io/<repo>/` as-is. Set `PAGES_CUSTOM_DOMAIN` for a custom
domain. For a manual build under a project path, use
`BASE_PATH=/<repository-name>/ npm run build`.

The workflows are in `.github/workflows/`. DNS, Pages settings, repository
variables and tokens are covered in [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md).

## Project structure

```
ArdaGenealogy/
├─ data/                 GEDCOM sources and curated overrides
│  ├─ gedcom/            Six GEDCOM files and their SOURCE-README.md
│  ├─ arda-links.json    Conservative arda.ir person matches
│  ├─ arda-links.overrides.json  Manual arda.ir person matches
│  ├─ arda-place-links.json  arda.ir place matches (empty = plain text)
│  ├─ names-fa.json      Persian spellings from the supplied name list
│  ├─ notes.json         Notes (Persian + English + sources)
│  └─ overrides.json     Researched corrections
├─ scripts/              Node build and data tools
├─ shared/               Normalization shared by build and browser
├─ src/                  Vite app (TypeScript, no UI framework)
│  ├─ app/               Routing, search, state, collapsing, focus scrolling
│  ├─ components/        Search, person card, icons
│  ├─ lib/               Search, formatting, router, DOM helpers
│  ├─ views/             Home, tree, guide, about, notfound, layout
│  └─ i18n.ts, config.ts, data.ts, types.ts, main.ts, styles.css
├─ tests/                Vitest and Playwright tests
├─ docs/                 Architecture, deployment, sources, notes, name review
└─ public/               Static assets and host headers
```

More detail: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

## Sources and credit

- Base GEDCOM data: [RobSis/middle-earth-genealogy-project](https://github.com/RobSis/middle-earth-genealogy-project), CC BY-SA 4.0.
- Persian encyclopedia links and research: [Arda Encyclopedia](https://arda.ir/).
- Cross-checks: [Tolkien Gateway](https://tolkiengateway.net/) and [The Encyclopedia of Arda](https://www.encyclopedia-of-arda.com/).
- Missing-character comparison: [LotrProject family tree](https://lotrproject.com/family-tree/); see [docs/MISSING-CHARACTERS.md](./docs/MISSING-CHARACTERS.md).
- Tolkien's names and stories belong to the Tolkien Estate; this is an
  unofficial fan-made archive.

See [NOTICE.md](./NOTICE.md) and [docs/DATA-SOURCES.md](./docs/DATA-SOURCES.md).

## Community and project files

- [Contributing](./CONTRIBUTING.md) · [Security policy](./SECURITY.md) ·
  [Code of conduct](./CODE_OF_CONDUCT.md)
- [Changelog](./CHANGELOG.md) · [Citation](./CITATION.cff)

## License

- Original code: [MIT + NO CLAUDE (MITNC-1.0)](./LICENSE). It is
  source-available rather than OSI open source: MIT-style terms for everyone,
  with all rights reserved against Anthropic, PBC and its affiliates.
- Derived genealogy data: [CC BY-SA 4.0](./LICENSE-DATA), following the source
  dataset.
