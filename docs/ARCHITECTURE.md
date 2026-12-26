# Architecture

## Shape

Arda Genealogy is a single-page static app. A Node script turns the vendored
GEDCOM files into JSON, Vite bundles TypeScript and CSS, and two static hosts
serve the result. There is no server, database or runtime API.

```
GEDCOM + curated JSON
        │
        ▼
scripts/build-data.mjs  ──►  public/data/
        │                     manifest.json
        │                     search-index.json
        │                     trees/<id>.json
        ▼
Vite + TypeScript SPA  ──►  dist/  ──►  Cloudflare Pages
                                    └─►  GitHub Pages
```

`scripts/build-data.mjs` is a thin CLI over `scripts/lib`, whose stages are
importable by tests:

- `config.mjs`: paths, tree definitions, curated JSON loading and URL checks.
- `gedcom.mjs`: GEDCOM line/node reader.
- `dates.mjs`: GEDCOM date parsing and era handling.
- `model.mjs`: people, families, generations, components and family groups.
- `emit.mjs`: search index, manifest and tree writers, data hash.

`scripts/build-arda-links.mjs` is a separate, network-bound CLI (`npm run
data:links`) that refreshes `data/arda-links.json` from arda.ir; it is not part
of `data:build`. Data-carried copy (tree names, notes, component branch
labels from `shared/branch-labels.mjs`) is bilingual in the JSON, while UI
chrome strings live in `src/i18n.ts`.

The scripts are type-checked with `checkJs` (`tsconfig.scripts.json`). Tests
import the stages to build temp GEDCOM fixtures, validate the generated JSON
contract and prove that two builds are byte-identical.

## Data model

`public/data/trees/<id>.json` contains:

- `meta`: localized tree name, description and theme.
- `stats`: counts used by the page header.
- `notes`: notes keyed by id.
- `people`: keyed by a stable per-tree key such as `eldar:p:elrond`. Keys are
  derived from `slugify(name)` (falling back to the GEDCOM id) and may gain a
  `-<title>` or `-<n>` suffix on collision, resolved in GEDCOM id order.
- `components`: connected components. Each component has generation rows; each
  row has family groups; each group has the parent keys and child keys. The
  tree page renders components of 3 or more people as main components and
  smaller ones as fragments.

The generation grouping is done at build time. The browser only renders it, so
the layout is deterministic and testable without a DOM.

`public/data/search-index.json` is a global, cross-tree index. For each identity
it keeps the entries from the first non-combined tree in `TREES` order (Elves →
Fathers of Men → Men → Dwarves → Hobbits); the combined `arda` tree is
preference 99 and only wins when no other tree has that identity (lowest
preference wins). A global result therefore opens one specific tree instead of
`arda`. Namesakes in the same tree are kept. A person can override the tree
choice with `searchTree` in `data/overrides.json`; for example Aragorn opens in
Men instead of Elves, where he appears only as Arwen's husband.

## Front end

- `src/app/` owns routing and language (`route.ts`), search behaviour
  (`search.ts`), collapsing and reset (`tree.ts`), focus scrolling
  (`focus.ts`) and shared app state, including search state (`state.ts`).
- `src/views/` renders pure HTML strings for each route.
- `src/components/` renders the search box, person cards and icons.
- `src/lib/search.ts` ranks matches. It folds Latin diacritics, normalizes
  Persian letters, and compares a Persian consonant skeleton with a Latin
  consonant skeleton as a fallback transliteration.
- `src/lib/router.ts` parses and writes the hash route.
- `src/lib/format.ts` formats dates, numbers and nation names.

No UI framework is used. The only runtime dependencies are self-hosted font
packages.

### Theming and direction

Each tree carries a theme id from `scripts/lib/config.mjs`; `src/app/route.ts`
sets it on `<body data-theme>`, and `src/styles.css` holds one accent block per
theme. Home tree cards mirror the same accents through `--card-accent` and
`--card-soft`, so a card matches its tree page. The tree-only floating to-top
button appears once `window.scrollY` passes `TO_TOP_THRESHOLD` (320px) in
`src/lib/dom.ts`; it is `visibility: hidden` until then so it leaves the tab
order. Placement uses logical `inset-inline-end` plus `env(safe-area-inset-right)`
in LTR and `env(safe-area-inset-left)` in RTL.

## Interaction model

- Every script-controlled collapsible element is `[data-collapsible]` with a
  `[data-collapse-toggle]` button carrying `aria-expanded`.
- Search results set `aria-activedescendant` on the combobox; the arrow keys
  move an active option and Enter opens it.
- Opening a search result walks up the DOM, removes `is-collapsed` from every
  ancestor, scrolls the card to the middle of the viewport and adds a temporary
  focus highlight.
- Reset reopens every collapsible, clears search and focus, removes the focus
  query from the URL and scrolls to the top of the genealogy.

## Routing

| Hash | Page |
| --- | --- |
| `#/` | Home |
| `#/tree/<id>` | Tree |
| `#/tree/<id>?focus=<person-key>` | Tree, opened at a person |
| `#/guide` | Guide |
| `#/about` | About |
| anything else | Not-found page |

Hash routing avoids GitHub Pages' 404 behavior for unknown paths.

Path routing and lazy rendering were evaluated and deliberately deferred
(2026-12-17): hash routing keeps both static hosts simple, and the full Arda
page renders all 853 people without virtualization. Revisit if the dataset or
SEO goals grow.

## Internationalization

`src/i18n.ts` holds two flat dictionaries. Tests require identical key sets and
no empty values. Persian is the default; switching updates `<html lang>` and
`dir` and re-renders the current route. Person names and note source titles
stay in their original Latin spelling inside `<bdi lang="en">` elements; a
place's original name sits beside the Persian in a `lang="en"` span.

## Accessibility

- Semantic landmarks, one `h1` per page, skip link.
- Keyboard-operable search combobox and collapsible controls.
- `aria-expanded`, `aria-controls`, `aria-activedescendant`, `aria-selected`.
- Focus-visible outlines, reduced-motion support and high-contrast ink.
- Automated axe checks run in the Playwright suite for home, tree, guide,
  about and the in-app not-found page; home and tree are also checked at a
  mobile viewport.

## Testing layers

1. **Unit** (`tests/*.test.ts`): GEDCOM parser, normalization, search ranking,
   date formatting, router, i18n parity.
2. **Data integrity**: the generated JSON is contract-checked (shape, references,
   sorted generations, every person placed once), every reference resolves, no
   cycles, generation numbers agree with parents, links are arda.ir only, and
   two builds are byte-identical including the data hash.
3. **DOM** (`happy-dom`): escaping, ancestor opening, a full app smoke test with
   mocked data.
4. **End-to-end** (`tests/e2e/`): real Chromium, responsive columns, overflow,
   scoped search, centering, reset, language direction and axe accessibility.

Vitest stubs `VITE_SITE_URL` and `VITE_REPO_URL` (`tests/setup-env.ts`), so the
about-page render test does not depend on a developer's local `.env`.

## Design choices

- **No framework.** The page is mostly static HTML plus a handful of delegated
  events; a framework would add weight and state for no gain.
- **Precomputed generations.** Family graphs are DAGs, not trees. Longest-path
  generations handle multiple ancestries without duplicating people. A
  married-in spouse with no recorded parents is lifted to the spouse's
  generation, and their descendants are settled afterwards, so a Man such as
  Aragorn does not appear above Arwen in the Elves tree. Rows are ancestry
  depth, not a chronological family row: in the combined tree a couple can sit
  far apart when both have recorded ancestries of very different lengths.
- **Conservative external links.** A missing link is better than a wrong one.
- **Notes over silent edits.** Disputed lore stays visible in the data and in
  the UI.
