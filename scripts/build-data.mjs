/**
 * Convert the vendored GEDCOM files into the static JSON consumed by the app.
 *
 * The output is deterministic: no timestamps, no filesystem-dependent values.
 * Every reference is resolved while building, so a broken GEDCOM fails the
 * build instead of producing a half-working page.
 *
 * This file is only the CLI entry point; the stages live in scripts/lib.
 */
import { runBuild } from "./lib/emit.mjs";

if (import.meta.main) {
  try {
    runBuild();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
