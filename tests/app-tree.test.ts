// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

describe("tree page interactions", () => {
  beforeEach(() => {
    vi.resetModules();
    document.body.innerHTML = "";
    window.history.replaceState(null, "", "#/tree/eldar");
    vi.stubGlobal("scrollTo", vi.fn());
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("toggles a collapsible box and keeps its button labels in sync", async () => {
    document.body.innerHTML = `
      <article data-collapsible>
        <header><button data-collapse-toggle aria-expanded="true" data-label-open="Open" data-label-close="Close"></button></header>
      </article>`;
    const { toggleCollapsible } = await import("../src/app/tree");
    const box = document.querySelector("[data-collapsible]")!;
    const toggle = document.querySelector<HTMLElement>("[data-collapse-toggle]")!;

    toggleCollapsible(toggle);
    expect(box.classList.contains("is-collapsed")).toBe(true);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.getAttribute("aria-label")).toBe("Open");
    expect(toggle.title).toBe("Open");

    toggleCollapsible(toggle);
    expect(box.classList.contains("is-collapsed")).toBe(false);
    expect(toggle.getAttribute("aria-label")).toBe("Close");
  });

  it("ignores a toggle outside a collapsible box and one without labels", async () => {
    const { toggleCollapsible } = await import("../src/app/tree");
    const loose = document.createElement("button");
    toggleCollapsible(loose);

    document.body.innerHTML = `
      <article data-collapsible>
        <header><button data-collapse-toggle aria-expanded="true"></button></header>
      </article>`;
    const toggle = document.querySelector<HTMLElement>("[data-collapse-toggle]")!;
    toggleCollapsible(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.hasAttribute("aria-label")).toBe(false);
  });

  it("collapses or expands everything, skipping boxes without a toggle", async () => {
    document.body.innerHTML = `
      <article data-collapsible>
        <header><button data-collapse-toggle aria-expanded="true" data-label-open="Open" data-label-close="Close"></button></header>
      </article>
      <article data-collapsible><div>no toggle</div></article>`;
    const { setRoot } = await import("../src/app/state");
    const { setAllCollapsed } = await import("../src/app/tree");
    setRoot(document.body);
    const toggle = document.querySelector<HTMLElement>("[data-collapse-toggle]")!;

    setAllCollapsed(true);
    expect(document.querySelectorAll(".is-collapsed")).toHaveLength(2);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(toggle.getAttribute("aria-label")).toBe("Open");

    setAllCollapsed(false);
    expect(document.querySelectorAll(".is-collapsed")).toHaveLength(0);
    expect(toggle.getAttribute("aria-label")).toBe("Close");
  });

  it("resets search, focus, selects and the hash, then scrolls to the tree", async () => {
    document.body.innerHTML = `
      <div data-search-root data-search-id="tree-search">
        <input id="tree-search" data-search-input value="Elrond" />
        <button data-search-clear></button>
      </div>
      <div class="is-focused"></div>
      <select data-generation-jump><option value="gen-1">1</option></select>
      <div id="genealogy-top"></div>`;
    const { getRoot, setRoot, state } = await import("../src/app/state");
    const { resetTree } = await import("../src/app/tree");
    setRoot(document.body);
    state.treeId = "eldar";

    resetTree();

    expect(getRoot().querySelector<HTMLInputElement>("[data-search-input]")?.value).toBe("");
    expect(getRoot().querySelector<HTMLElement>("[data-search-clear]")?.hidden).toBe(true);
    expect(getRoot().querySelectorAll(".is-focused")).toHaveLength(0);
    expect(getRoot().querySelector<HTMLSelectElement>("[data-generation-jump]")?.value).toBe("");
    expect(window.location.hash).toBe("#/tree/eldar");
    expect(state.currentHash).toBe("#/tree/eldar");
    expect(window.scrollTo).toHaveBeenCalled();
  });

  it("survives a search root without parts and a page without a scroll target", async () => {
    document.body.innerHTML = `<div data-search-root></div>`;
    const { setRoot, state } = await import("../src/app/state");
    const { resetTree } = await import("../src/app/tree");
    setRoot(document.body);
    state.treeId = null;

    expect(() => resetTree()).not.toThrow();
    expect(window.location.hash).toBe("#/tree/eldar");
    expect(window.scrollTo).not.toHaveBeenCalled();
  });
});
