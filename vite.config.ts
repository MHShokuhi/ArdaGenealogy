import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { defineConfig, loadEnv } from "vite";

// Cloudflare Web Analytics origins: see docs/DEPLOYMENT.md (must match public/_headers).
const CSP =
  "default-src 'self'; script-src 'self' 'sha256-ZnUp6ToAH62cq3NLa3uOCRX9YRO8ZO1TQTVG5509Fsk=' https://static.cloudflareinsights.com; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; base-uri 'none'; form-action 'none'";

function normalizeSiteUrl(value: string | undefined): string | undefined {
  const trimmed = value?.trim().replace(/\/$/, "");
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" ? parsed.href.replace(/\/$/, "") : undefined;
  } catch {
    return undefined;
  }
}

function escapeAttribute(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll("'", "&#39;");
}

/**
 * public/404.html is copied verbatim, so prefix its root-absolute links with
 * the deployment base. Reject any other root-absolute link instead of shipping
 * a page that points outside the site.
 */
export function rewrite404Html(page: string, base: string): string {
  const rewritten = page
    .replaceAll('href="/404.css"', `href="${base}404.css"`)
    .replaceAll('href="/"', `href="${base}"`);
  const outsideBase = [...rewritten.matchAll(/(?:href|src)="(\/[^"]*)"/g)]
    .map((match) => match[1] ?? "")
    .filter((url) => !url.startsWith(base));
  if (outsideBase.length > 0) {
    throw new Error(`404.html has links outside base ${base}: ${outsideBase.join(", ")}`);
  }
  return rewritten;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const siteUrl = normalizeSiteUrl(env.VITE_SITE_URL);
  const rawBase = process.env.BASE_PATH || "/";
  const base = rawBase.endsWith("/") ? rawBase : `${rawBase}/`;

  return {
    base,
    plugins: [
      {
        name: "site-meta",
        transformIndexHtml(html, ctx) {
          const processed = !siteUrl
            ? html
                .replace(/\s*<link rel="canonical"[^>]*>/, "")
                .replace(/\s*<meta property="og:url"[^>]*>/, "")
                .replace(/\s*<meta property="og:image"[^>]*>/, "")
                .replace(/\s*<meta property="og:image:alt"[^>]*>/, "")
                .replace(/\s*<meta property="og:image:width"[^>]*>/, "")
                .replace(/\s*<meta property="og:image:height"[^>]*>/, "")
                .replace(/\s*<meta name="twitter:image"[^>]*>/, "")
                .replace(/\s*<meta name="twitter:image:alt"[^>]*>/, "")
            : html.replaceAll("__SITE_URL__", () => escapeAttribute(siteUrl));
          if (ctx.server) return processed;
          return {
            html: processed,
            tags: [
              {
                tag: "meta",
                attrs: { "http-equiv": "Content-Security-Policy", content: CSP },
                injectTo: "head-prepend",
              },
            ],
          };
        },
        async closeBundle() {
          // The 404 page is copied verbatim, so rewrite its links for the base.
          const file = join(process.cwd(), "dist", "404.html");
          let page: string;
          try {
            page = await readFile(file, "utf8");
          } catch (error) {
            // No 404 page in output (custom outDir): nothing to rewrite.
            if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
            throw error;
          }
          const rewritten = rewrite404Html(page, base);
          if (rewritten !== page) await writeFile(file, rewritten);

          if (siteUrl) {
            // Point robots.txt at the sitemap emitted above; the host address
            // is only known here.
            const robotsFile = join(process.cwd(), "dist", "robots.txt");
            const robots = await readFile(robotsFile, "utf8");
            const line = `Sitemap: ${siteUrl}/sitemap.xml`;
            if (!robots.includes(line)) {
              await writeFile(robotsFile, `${robots.trimEnd()}\n\n${line}\n`);
            }
          }
        },
      },
      {
        name: "agent-files",
        apply: "build",
        async generateBundle() {
          // The docs are the source of truth; concatenating them here keeps
          // llms-full.txt from drifting.
          const documents = [
            "README.md",
            "GLOSSARY.md",
            "CONTRIBUTING.md",
            "SECURITY.md",
            "CODE_OF_CONDUCT.md",
            "NOTICE.md",
            "CHANGELOG.md",
            "docs/ARCHITECTURE.md",
            "docs/DATA-SOURCES.md",
            "docs/DEPLOYMENT.md",
            "docs/NAMES-FA-REVIEW.md",
            "docs/PARENTAGE-NOTES.md",
            "docs/adr/0001-hash-routing-and-full-render.md",
            "docs/adr/0002-vendored-gedcom-with-curated-overlays.md",
          ];
          const parts = await Promise.all(
            documents.map(async (document) => {
              const text = await readFile(join(process.cwd(), document), "utf8");
              return `## ${document}\n\n${text.trim()}`;
            }),
          );
          this.emitFile({
            type: "asset",
            fileName: "llms-full.txt",
            source: `# Arda Genealogy - full documentation\n\nGenerated by the build from the repository documents; the repository is the source of truth.\n\n${parts.join("\n\n---\n\n")}\n`,
          });
          if (siteUrl) {
            // Hash routing means the root is the only real path.
            this.emitFile({
              type: "asset",
              fileName: "sitemap.xml",
              source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${escapeAttribute(siteUrl)}/</loc>\n  </url>\n</urlset>\n`,
            });
          }
        },
      },
    ],
    build: {
      target: "es2022",
      sourcemap: false,
    },
  };
});
