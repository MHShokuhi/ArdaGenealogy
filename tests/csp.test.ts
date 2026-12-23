import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

function directives(policy: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const part of policy.split(";")) {
    const tokens = part.trim().split(/\s+/).filter(Boolean);
    if (tokens.length > 0) map.set(tokens[0] as string, tokens.slice(1).sort());
  }
  return map;
}

const viteConfig = readFileSync(join(process.cwd(), "vite.config.ts"), "utf8");
const metaMatch = /const CSP =\s*\n\s*"([^"]+)"/.exec(viteConfig);
const headers = readFileSync(join(process.cwd(), "public", "_headers"), "utf8");
const headerMatch = /Content-Security-Policy:\s*(.+)/.exec(headers);
const indexHtml = readFileSync(join(process.cwd(), "index.html"), "utf8");
const jsonLd = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(indexHtml)?.[1];

describe("CSP policies", () => {
  it("keeps the meta and header policies in sync", () => {
    expect(metaMatch, "CSP constant in vite.config.ts").not.toBeNull();
    expect(headerMatch, "Content-Security-Policy in public/_headers").not.toBeNull();
    const meta = directives(metaMatch![1] as string);
    const header = directives(headerMatch![1] as string);
    // frame-ancestors cannot be delivered via a meta tag; _headers adds it.
    header.delete("frame-ancestors");
    expect(header).toEqual(meta);
  });

  it("allows no inline style or script", () => {
    for (const source of [metaMatch![1] as string, headerMatch![1] as string]) {
      expect(source).not.toContain("'unsafe-inline'");
    }
  });

  it("allows the static JSON-LD block by hash", () => {
    expect(jsonLd, "JSON-LD block in index.html").toBeDefined();
    const hash = `'sha256-${createHash("sha256")
      .update(jsonLd as string)
      .digest("base64")}'`;
    for (const source of [metaMatch![1] as string, headerMatch![1] as string]) {
      expect(source).toContain(hash);
    }
  });
});
