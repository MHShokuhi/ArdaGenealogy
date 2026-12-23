import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";

// Fail only the final temp -> output rename, so the restore path runs.
const swap = vi.hoisted(() => ({ fail: false }));

vi.mock("node:fs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:fs")>();
  return {
    ...actual,
    renameSync: (from: string, to: string) => {
      if (swap.fail && from.endsWith(".tmp")) throw new Error("simulated rename failure");
      actual.renameSync(from, to);
    },
  };
});

import { runBuild } from "../scripts/lib/emit.mjs";

const created: string[] = [];

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "arda-swap-"));
  created.push(dir);
  return dir;
}

afterEach(() => {
  swap.fail = false;
  for (const dir of created.splice(0)) rmSync(dir, { recursive: true, force: true });
  vi.restoreAllMocks();
});

it("restores the previous output when the final swap fails", () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const outDir = join(tempDir(), "out");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "manifest.json"), "previous");

  swap.fail = true;
  expect(() => runBuild({ outDir })).toThrow("simulated rename failure");

  expect(readFileSync(join(outDir, "manifest.json"), "utf8")).toBe("previous");
  expect(existsSync(`${outDir}.old`)).toBe(false);
});

it("has nothing to restore when there was no previous output", () => {
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const outDir = join(tempDir(), "out");

  swap.fail = true;
  expect(() => runBuild({ outDir })).toThrow("simulated rename failure");

  expect(existsSync(outDir)).toBe(false);
});
