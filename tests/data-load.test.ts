import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeManifest, makeTree } from "./fixtures";

const manifest = makeManifest();
const tree = makeTree();
const searchIndex = Object.values(tree.people).map((person) => ({
  key: person.key,
  tree: person.tree,
  name: person.name,
  aliases: person.aliases,
  title: person.title,
  nation: person.nation,
  birth: person.birth,
}));

function json(data: unknown): Response {
  return { ok: true, json: async () => data } as unknown as Response;
}

describe("loadJson", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("retries a failed request instead of caching the rejection", async () => {
    let calls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        calls++;
        if (calls === 1) {
          return { ok: false, status: 500, json: async () => null } as unknown as Response;
        }
        return json(manifest);
      }),
    );
    const { loadManifest } = await import("../src/data");
    await expect(loadManifest()).rejects.toThrow("Could not load manifest.json: 500");
    await expect(loadManifest()).resolves.toEqual(manifest);
    expect(calls).toBe(2);
  });

  it("rejects malformed manifests, trees and search indexes", async () => {
    const respond = (body: unknown) =>
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => json(body)),
      );

    respond({ trees: [] });
    const { loadManifest, loadSearchIndex, loadTree } = await import("../src/data");
    await expect(loadManifest()).rejects.toThrow("Invalid manifest.json");

    respond({ ...manifest, trees: [{ id: "eldar" }] });
    await expect(loadManifest()).rejects.toThrow("Invalid manifest.json: bad tree entry");

    respond({ ...manifest, trees: [{ ...manifest.trees[0], id: "not-a-tree" }] });
    await expect(loadManifest()).rejects.toThrow("Invalid manifest.json: bad tree entry");

    respond({ ...manifest, trees: [{ ...manifest.trees[0], stats: "nope" }] });
    await expect(loadManifest()).rejects.toThrow("Invalid manifest.json: bad tree entry");

    respond(manifest);
    await expect(loadManifest()).resolves.toBeDefined();

    respond({ meta: {}, people: {} });
    await expect(loadTree("eldar")).rejects.toThrow("Invalid tree data");

    respond({ ...tree, people: { bad: { key: 1 } } });
    await expect(loadTree("eldar")).rejects.toThrow("Invalid tree data");

    respond({ ...tree, notes: { bad: { id: "x" } } });
    await expect(loadTree("eldar")).rejects.toThrow("Invalid tree data");

    respond({ ...tree, components: [{ id: "x" }] });
    await expect(loadTree("eldar")).rejects.toThrow("Invalid tree data");

    respond({ ...tree, components: ["nope"] });
    await expect(loadTree("eldar")).rejects.toThrow("Invalid tree data");

    respond({
      ...tree,
      components: [{ ...tree.components[0], generations: [{ index: 0, groups: [{}] }] }],
    });
    await expect(loadTree("eldar")).rejects.toThrow("Invalid tree data");

    const elrond = tree.people["eldar:p:elrond"]!;
    for (const birth of [
      { ...elrond.birth, year: "nope" },
      { ...elrond.birth, day: "nope" },
      { ...elrond.birth, month: 3 },
      { ...elrond.birth, era: 3 },
      { ...elrond.birth, estimated: "yes" },
      "nope",
    ]) {
      respond({ ...tree, people: { [elrond.key]: { ...elrond, birth } } });
      await expect(loadTree("eldar")).rejects.toThrow("Invalid tree data");
    }

    for (const patch of [
      { people: { bad: "nope" } },
      { people: [] },
      { people: { [elrond.key]: { ...elrond, key: 1 } } },
      { people: { [elrond.key]: { ...elrond, tree: "not-a-tree" } } },
      { people: { [elrond.key]: { ...elrond, name: 1 } } },
      { people: { [elrond.key]: { ...elrond, nameFa: 1 } } },
      { people: { [elrond.key]: { ...elrond, aliases: "x" } } },
      { people: { [elrond.key]: { ...elrond, title: 1 } } },
      { people: { [elrond.key]: { ...elrond, sex: 1 } } },
      { people: { [elrond.key]: { ...elrond, nation: 1 } } },
      { people: { [elrond.key]: { ...elrond, unnamed: "x" } } },
      { people: { [elrond.key]: { ...elrond, death: "x" } } },
      { people: { [elrond.key]: { ...elrond, birthPlace: 1 } } },
      { people: { [elrond.key]: { ...elrond, birthPlaceFa: 1 } } },
      { people: { [elrond.key]: { ...elrond, birthPlaceUrl: 1 } } },
      { people: { [elrond.key]: { ...elrond, deathPlace: 1 } } },
      { people: { [elrond.key]: { ...elrond, deathPlaceFa: 1 } } },
      { people: { [elrond.key]: { ...elrond, deathPlaceUrl: 1 } } },
      { people: { [elrond.key]: { ...elrond, parents: "x" } } },
      { people: { [elrond.key]: { ...elrond, spouses: "x" } } },
      { people: { [elrond.key]: { ...elrond, children: "x" } } },
      { people: { [elrond.key]: { ...elrond, noteIds: "x" } } },
      { people: { [elrond.key]: { ...elrond, ardaUrl: 1 } } },
      { stats: { ...tree.stats, births: "x" } },
      { stats: { ...tree.stats, eras: "x" } },
    ]) {
      respond({ ...tree, ...patch });
      await expect(loadTree("eldar")).rejects.toThrow("Invalid tree data");
    }

    respond("nope");
    await expect(loadSearchIndex()).rejects.toThrow("Invalid search index");

    respond([{ key: "x", tree: "not-a-tree", name: "X" }]);
    await expect(loadSearchIndex()).rejects.toThrow("Invalid search index");
  });

  it("versions tree and search-index requests with the manifest data hash", async () => {
    const urls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = String(input);
        urls.push(url);
        if (url.endsWith("manifest.json")) return json({ ...manifest, dataHash: "abc123" });
        if (url.includes("trees/")) return json(tree);
        return json(searchIndex);
      }),
    );
    const { loadTree, loadSearchIndex } = await import("../src/data");
    await loadTree("eldar");
    await loadSearchIndex();
    expect(urls).toEqual([
      expect.stringMatching(/data\/manifest\.json$/),
      expect.stringMatching(/data\/trees\/eldar\.json\?v=abc123$/),
      expect.stringMatching(/data\/search-index\.json\?v=abc123$/),
    ]);
  });
});
