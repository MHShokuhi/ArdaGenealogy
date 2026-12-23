# Vendored GEDCOM with curated overlays

The base genealogy comes from the Middle-earth Genealogy Project's GEDCOM files
(CC BY-SA 4.0), and Tolkien's writings disagree about some parentages, so no
single source can be silently authoritative. We commit the six `.ged` files
unmodified and record every correction, source link and explanatory note in
curated JSON overlays under `data/`, because byte-identical vendored sources
keep the build reproducible and auditable while each overlay entry stays
reviewable and attributable.

## Considered Options

- **Editing the vendored GEDCOM directly.** Fewer inputs, but the upstream data
  would no longer be recognizable and original facts would blur with curated
  corrections.
- **Forking the upstream dataset.** Same loss of provenance, plus a second
  genealogy dataset to maintain.
- **Fetching the sources at build time.** Non-reproducible builds and a network
  dependency; the link-matcher script that does fetch writes committed output
  instead.

## Consequences

- Unmatched override, note and link-override keys fail the build, as do
  untrusted source URLs, so overlays do not rot silently.
- Disputed lineage stays visible on the card as a **Lineage note** rather than
  being resolved by guesswork.
