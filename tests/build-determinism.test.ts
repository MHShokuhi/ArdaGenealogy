import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { runBuild } from "../scripts/lib/emit.mjs";

const created: string[] = [];

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "arda-determinism-"));
  created.push(dir);
  return dir;
}

function listFiles(dir: string, prefix = ""): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...listFiles(join(dir, entry.name), relative));
    else files.push(relative);
  }
  return files;
}

function manifestHash(dir: string): string {
  const manifest = JSON.parse(readFileSync(join(dir, "manifest.json"), "utf8")) as {
    dataHash: string;
  };
  return manifest.dataHash;
}

afterEach(() => {
  for (const dir of created.splice(0)) rmSync(dir, { recursive: true, force: true });
  vi.restoreAllMocks();
});

it("builds byte-identical output twice, including the data hash", () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const first = tempDir();
  const second = tempDir();
  runBuild({ outDir: first });
  runBuild({ outDir: second });

  const firstFiles = listFiles(first).sort();
  expect(listFiles(second).sort()).toEqual(firstFiles);
  for (const file of firstFiles) {
    expect(readFileSync(join(second, file)).equals(readFileSync(join(first, file))), file).toBe(
      true,
    );
  }
  expect(manifestHash(first)).toMatch(/^[0-9a-f]{16}$/);
  expect(manifestHash(second)).toBe(manifestHash(first));
});
