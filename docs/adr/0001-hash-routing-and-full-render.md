# Hash routing and full rendering

The app is a static bundle served by Cloudflare Pages and GitHub Pages with no
server or rewrite rules, and the combined Arda **Tree** held 724 people when
this decision was written (853 today). We
route through the URL hash (`#/tree/eldar`) and render a **Tree** page in full
instead of lazy-rendering generations, because hash routes need no 404 fallback
on either host and the whole page stays small enough to render without
virtualization.

## Considered Options

- **Path routing with host rewrites.** Cleaner URLs and better SEO, but GitHub
  Pages has no server-side rewrite and would need a committed 404 fallback;
  hash routing keeps both hosts simple.
- **Lazy rendering by generation.** Less DOM on first paint, but adds loading
  placeholders, complicates search-to-person scrolling and reset, and the full
  page is practical at this size.

## Consequences

- Tree pages are not separate indexable paths; the GitHub Pages mirror is
  `noindex` and the Cloudflare deployment is the canonical site.
- Search, reset and collapse operate on the whole rendered page.

Revisit if the dataset or SEO goals grow.
