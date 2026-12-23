# Deployment

The same static `dist/` directory is published to two hosts:

| Host | Intended address | Host-specific file |
| --- | --- | --- |
| Cloudflare Pages | your custom domain | `public/_headers` |
| GitHub Pages | a different custom domain, or `https://<user>.github.io/<repo>/` | none committed; the workflow writes `dist/CNAME` |

Hash routing (`#/tree/eldar`) means no server rewrite rules are needed on
either host.

## Configuration lives outside the code

No deployment-specific value is committed. Set values in `.env` locally, as
GitHub repository variables, or as Cloudflare Pages environment variables:

| Variable | Used by | Purpose |
| --- | --- | --- |
| `VITE_SITE_URL` | Build | Public address shown on the About page and in metadata. On GitHub Pages it defaults to the Pages URL. |
| `VITE_REPO_URL` | Build | Public code repository shown on the About page. On GitHub Pages it defaults to the fork. |
| `BASE_PATH` | Build | Sub-path the site is served from. GitHub Pages derives it; set it only to override. |
| `PAGES_CUSTOM_DOMAIN` | GitHub Actions | Domain written to `dist/CNAME` and used as the default site URL (GitHub Pages only) |
| `NODE_VERSION` | Cloudflare Pages build | Node version for Cloudflare's build (`26`) |

A fork needs no source edit: GitHub Pages works with no variables at all, and
Cloudflare Pages needs only the environment variables in its dashboard. If
`VITE_SITE_URL` is unset in a local build, the About page says that no address
is configured instead of showing someone else's domain.

The Deploy workflow resolves three values before building:

- `site_url`: `VITE_SITE_URL`, else `https://<PAGES_CUSTOM_DOMAIN>`, else the
  `github.io` address (`https://<user>.github.io/<repo>` for a project site,
  `https://<user>.github.io` when the repository is `<user>.github.io`).
- `base_path`: `BASE_PATH`, else `/` for a custom domain or user site, else
  `/<repo>/` for a project site.
- `repo_url`: `VITE_REPO_URL`, else `https://github.com/<user>/<repo>`.

`VITE_SITE_URL` must be `https`; an `http` value is ignored for canonical and
Open Graph metadata. Include the sub-path when you override it for a project
site (`https://<user>.github.io/<repo>`).

## Build locally

```bash
npm ci
npm run build
npm run preview
```

For a manual build of a GitHub Pages **project** URL
(`https://user.github.io/ArdaGenealogy/`) instead of a custom domain, set the
base path:

```bash
BASE_PATH=/ArdaGenealogy/ npm run build
```

With a custom domain the base path is `/`. The Deploy workflow does this
automatically; the variable is only for local or Cloudflare builds.

## GitHub Pages

### Default `github.io` address (clone and go)

1. Push the repository (or a fork) to GitHub.
2. If this is a fork, open the **Actions** tab and enable the workflows; GitHub
   disables Actions in forks until you confirm.
3. In **Settings → Pages**, set **Source** to **GitHub Actions**.
4. Run the **Deploy** workflow (or push to `main`).

Nothing else is needed for `https://<user>.github.io/<repo>/`. The workflow
derives the site URL, base path and repository link from the repository, so
assets, the 404 page and the About page all point at your copy.

The GitHub Pages deployment is marked `noindex` because Cloudflare Pages is the
canonical site in this project. If your fork's GitHub Pages site is your only
deployment and should be indexed, remove the "Mark the mirror as noindex" step
from `.github/workflows/deploy.yml`.

### Custom subdomain

1. Do the steps above.
2. Add repository variable `PAGES_CUSTOM_DOMAIN` with your domain. The
   workflow writes it into `dist/CNAME` and uses it as the default site URL.
3. In **Settings → Pages → Custom domain**, enter the same domain and save.
4. Add a DNS record at your DNS provider:
   - Type: `CNAME`
   - Name: the subdomain label (`genealogy-dev`)
   - Target: `<github-user>.github.io`
   - Do not proxy the record while GitHub issues the certificate. A proxied
     CNAME (for example a Cloudflare orange cloud) hides the host GitHub needs
     to verify, and **Enforce HTTPS** then fails.
5. Enable **Enforce HTTPS** after the certificate is issued.

For an apex domain GitHub wants `A`/`ALIAS` records instead of a `CNAME`; a
subdomain is simpler.

The workflow uses `actions/configure-pages`, `actions/upload-pages-artifact`
and `actions/deploy-pages`. It needs `pages: write` and `id-token: write`, which
are already declared in `.github/workflows/deploy.yml`. Pages must be enabled
(GitHub cannot enable it with the default token), and a private repository
needs a plan that supports Pages.

## Cloudflare Pages

The Cloudflare deployment runs through Cloudflare's own Git integration, not
GitHub Actions. No Cloudflare secrets live in GitHub, and `deploy.yml` does not
touch Cloudflare.

1. In the Cloudflare dashboard, **Workers & Pages → Create → Pages → Connect
   to Git**, authorize the GitHub app and select this repository.
2. Production branch: `main`. Project name: `arda-genealogy` (or your own).
3. Build command: `npm run check` (`npm run build` is the minimum). Build
   output directory: `dist`. Root directory: `/`.
4. Environment variables, for both Production and Preview:
   - `VITE_SITE_URL`
   - `VITE_REPO_URL`
   - `NODE_VERSION=26`
   - `BASE_PATH=/<path>/` only if the site is served under a sub-path.
5. In **Pages → your project → Custom domains**, add your domain, then create
   the DNS record Cloudflare asks for. If the zone is on Cloudflare, it is
   usually a proxied `CNAME` to `<project>.pages.dev`.
6. Every push to `main` deploys; other branches get preview deployments.

`wrangler.toml` declares `pages_build_output_dir = "dist"` so local Wrangler
commands work; the dashboard integration uses its own output-directory
setting.

Cloudflare builds independently from GitHub Actions: it checks out the source
and runs the build command in its own environment, it does not consume the
`dist` artifact that `ci.yml` verified. Keep the build command at
`npm run check` so failing lint, types, tests or build block the Cloudflare
deploy, and keep `NODE_VERSION` and the environment variables in sync with the
workflows. Playwright e2e still runs only in GitHub Actions, so a preview can
exist for a commit whose e2e job failed.

## What differs between hosts

- Cloudflare reads `public/_headers` for security and cache headers (CSP, HSTS,
  nosniff, frame denial, immutable assets, no-cache manifest). GitHub Pages
  ignores it, so the mirror relies on the meta CSP in `index.html` and
  `404.html` plus the referrer meta; `frame-ancestors`, HSTS and the other
  HTTP headers cannot be delivered on GitHub Pages. Accepted risk for a
  read-only, `noindex`, unauthenticated mirror — revisit if the mirror ever
  gains accounts or user input.
- Cloudflare Web Analytics is enabled for the zone (automatic setup in the
  Cloudflare dashboard injects the beacon). Both CSPs therefore allow
  `https://static.cloudflareinsights.com` in `script-src` and
  `https://cloudflareinsights.com` in `connect-src`: the header policy in
  `public/_headers` and the meta policy injected by `vite.config.ts`. Keep
  the two in sync. To disable analytics, turn it off in the Cloudflare
  dashboard and remove both origins from both CSPs.
- Privacy: the app sets no cookies. It stores only the language preference in
  `localStorage` and per-route scroll positions in `sessionStorage`, on the
  visitor's device. The Cloudflare beacon is cookieless; revisit this note if
  you add analytics that set cookies.
- The GitHub Pages mirror is injected with `<meta name="robots" content="noindex">`
  in `index.html` and `404.html` by the workflow; the Cloudflare Pages
  deployment is the canonical site (`VITE_SITE_URL`).
- GitHub Pages gets `dist/CNAME` from the `PAGES_CUSTOM_DOMAIN` variable during
  deployment. Cloudflare ignores that file and uses the custom domain from its
  dashboard.
- The GitHub Pages workflow builds with the base path GitHub serves the site
  from (`/<repo>/` for a project site, `/` for a user site or custom domain).
  Cloudflare builds with `/` unless `BASE_PATH` is set, which is why a
  sub-path deployment there needs the variable.
- Upstream links remain where they are repository metadata rather than
  deployment output: the README badge, `CITATION.cff`, `package.json`,
  `SECURITY.md`, the issue-template links, the JSON-LD block in `index.html`,
  `public/llms.txt` and `public/.well-known/security.txt`. `VITE_REPO_URL`
  updates the About page; edit the rest only if your fork should be attributed
  differently. The JSON-LD block stays static because its CSP hash is pinned in
  `public/_headers` and `vite.config.ts`.
- Both serve the same `index.html`, `data/` and hashed assets.
- `public/.nojekyll` keeps GitHub from running Jekyll and hiding files that
  start with an underscore.

## Agent-facing files

The build ships files meant for automated readers; both hosts serve them:

- `public/llms.txt` - a short index of the site and its machine-readable JSON
  data ([llmstxt.org](https://llmstxt.org/)).
- `llms-full.txt` - generated by the Vite build from the repository documents,
  so an agent gets the full documentation in one file.
- `public/.well-known/security.txt` - RFC 9116 contact for security reports.
- `sitemap.xml` - emitted at build time only when `VITE_SITE_URL` is set (the
  GitHub Pages workflow supplies it automatically). The app is one hash-routed
  page, so the sitemap lists only the root URL.
- `robots.txt` - allows browsing and search, and disallows Anthropic crawlers,
  matching the MITNC-1.0 code license. Update it if the license changes.

## Rollback

Both hosts keep deployment history. Roll back in the Cloudflare Pages dashboard
or re-run the GitHub Pages workflow from an earlier commit. No database or
server state is involved.

## Checklist

- [ ] `npm run check` passes.
- [ ] `npm run build && npm run test:e2e` passes.
- [ ] (Fork) Actions are enabled and Pages source is GitHub Actions.
- [ ] `VITE_SITE_URL` and `VITE_REPO_URL` are set, or the GitHub Pages defaults
      are acceptable.
- [ ] For a custom domain: `PAGES_CUSTOM_DOMAIN` is set, the domain is in Pages
      settings, DNS points at `<user>.github.io`, and the record is not proxied
      while the certificate is issued.
- [ ] Cloudflare custom domain is verified.
- [ ] Both URLs serve the current build.
- [ ] HTTPS is enabled on both.
