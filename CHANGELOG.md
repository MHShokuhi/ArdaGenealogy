# Changelog

All notable changes are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- Optional `searchTree` override in `data/overrides.json`: a global search
  result for that person opens the chosen tree instead of the first-ranked one.

### Fixed

- A married-in spouse with no recorded parents is placed at the spouse's
  generation instead of at the top of the tree; Aragorn now sits beside Arwen in
  the Elves tree.

## [1.0.0] - 2026-12-22

### Added

- Initial public release: a bilingual (Persian/English) static genealogy
  explorer for six Tolkien family trees (Elves, Fathers of Men, Men, Dwarves,
  Hobbits and combined Arda).
- Global and per-tree search, generation explorer, collapsible branches, person
  cards with dates, places, relations and lineage notes, and Arda Encyclopedia
  links.
- A GEDCOM build pipeline with curated JSON overlays, data-integrity tests and
  deterministic output.

[1.0.0]: https://github.com/MHShokuhi/ArdaGenealogy/releases/tag/v1.0.0
