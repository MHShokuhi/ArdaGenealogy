// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { makeManifest } from "./fixtures";

const manifest = makeManifest();
const searchIndex = [
  {
    key: "eldar:p:elrond",
    tree: "eldar",
    name: "Elrond",
    aliases: [],
    title: null,
    nation: "half-elf",
    birth: null,
    death: null,
  },
];

function json(data: unknown): Response {
  return { ok: true, json: async () => data } as unknown as Response;
}

function searchDom(): void {
  document.body.innerHTML = `
    <div data-search-root data-search-id="s" data-search-scope="global">
      <input id="s" data-search-input />
      <button data-search-clear hidden></button>
      <div id="s-results" hidden></div>
      <p id="s-status" role="status"></p>
    </div>`;
}

describe("search controller", () => {
  beforeEach(async () => {
    vi.resetModules();
    vi.useRealTimers();
    searchDom();
    const { setRoot } = await import("../src/app/state");
    setRoot(document.body);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = String(input);
        if (url.includes("manifest.json")) return json(manifest);
        if (url.includes("search-index.json")) return json(searchIndex);
        return { ok: false, status: 404, json: async () => null } as unknown as Response;
      }),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("closes the popup for an empty query and clears a root on demand", async () => {
    const { clearSearch, closeSearch, scheduleSearch } = await import("../src/app/search");
    const input = document.getElementById("s") as HTMLInputElement;
    const results = document.getElementById("s-results")!;
    results.hidden = false;
    input.setAttribute("aria-expanded", "true");

    input.value = "   ";
    scheduleSearch(input);
    expect(results.hidden).toBe(true);
    expect(input.getAttribute("aria-expanded")).toBe("false");

    input.value = "Elrond";
    clearSearch(input.closest("[data-search-root]"));
    expect(input.value).toBe("");

    clearSearch(null);
    expect(() => closeSearch("missing")).not.toThrow();
  });

  it("shows a loading status, then results, and renders the error state", async () => {
    const { scheduleSearch } = await import("../src/app/search");
    const input = document.getElementById("s") as HTMLInputElement;

    input.value = "Elrond";
    scheduleSearch(input);
    await vi.waitFor(() => expect(document.querySelector("[data-result-index]")).not.toBeNull());
    expect(document.getElementById("s-status")?.textContent).not.toBe("");
    expect(input.getAttribute("aria-controls")).toBe("s-listbox");
    expect(input.hasAttribute("aria-busy")).toBe(false);
  });

  it("reports a failed search index fetch and recovers later", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = String(input);
        if (url.includes("manifest.json")) return json(manifest);
        throw new Error("offline");
      }),
    );
    const { scheduleSearch } = await import("../src/app/search");
    const input = document.getElementById("s") as HTMLInputElement;
    input.value = "Elrond";
    scheduleSearch(input);

    await vi.waitFor(() =>
      expect(document.getElementById("s-results")?.textContent).toContain("دسترس نیست"),
    );
    expect(input.getAttribute("aria-expanded")).toBe("true");
    expect(document.getElementById("s-status")?.textContent).not.toBe("");
  });

  it("cancels pending timers and can reopen results on focus", async () => {
    const { cancelPendingSearches, closeSearch, reopenSearch, scheduleSearch } = await import(
      "../src/app/search"
    );
    const { setRoot } = await import("../src/app/state");
    setRoot(document.body);
    const input = document.getElementById("s") as HTMLInputElement;

    input.value = "Elrond";
    scheduleSearch(input);
    cancelPendingSearches();
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(document.querySelector("[data-result-index]")).toBeNull();

    reopenSearch(input); // no results yet: runs the search
    await vi.waitFor(() => expect(document.querySelector("[data-result-index]")).not.toBeNull());
    reopenSearch(input); // already open: no-op
    closeSearch("s");
    input.value = "";
    reopenSearch(input); // empty: no-op
  });

  it("ignores keydowns that are not search input events", async () => {
    const { onSearchKeydown } = await import("../src/app/search");
    const input = document.getElementById("s") as HTMLInputElement;
    input.addEventListener("keydown", onSearchKeydown);
    document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" }));
    input.dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, isComposing: true }),
    );
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  });

  it("opens the first result when Enter is pressed before the debounce fires", async () => {
    const { onSearchKeydown, scheduleSearch } = await import("../src/app/search");
    const input = document.getElementById("s") as HTMLInputElement;
    input.addEventListener("keydown", onSearchKeydown);
    input.value = "Elrond";
    scheduleSearch(input);

    const event = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true });
    input.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);

    await vi.waitFor(() => expect(window.location.hash).toContain("focus=eldar%3Ap%3Aelrond"));
  });

  it("renders an empty result state, keeps aria-controls and survives arrows/Enter", async () => {
    const { onSearchKeydown, scheduleSearch } = await import("../src/app/search");
    const input = document.getElementById("s") as HTMLInputElement;
    input.addEventListener("keydown", onSearchKeydown);
    input.value = "zzzzzz";
    scheduleSearch(input);

    await vi.waitFor(() => expect(document.querySelector(".search-empty")).not.toBeNull());
    expect(input.getAttribute("aria-controls")).toBe("s-results");
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    document.querySelector("[data-search-clear]")?.remove();
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  });

  it("chooses a result with Enter after arrow navigation", async () => {
    const { onSearchKeydown, scheduleSearch } = await import("../src/app/search");
    const input = document.getElementById("s") as HTMLInputElement;
    input.addEventListener("keydown", onSearchKeydown);
    input.value = "Elrond";
    scheduleSearch(input);
    await vi.waitFor(() => expect(document.querySelector("[data-result-index]")).not.toBeNull());

    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(document.querySelector("[data-result-index]")?.getAttribute("aria-selected")).toBe(
      "true",
    );
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Tab", bubbles: true }));
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(window.location.hash).toContain("focus=eldar%3Ap%3Aelrond");
  });

  it("drops a response when the input changed while it was loading", async () => {
    let resolveIndex!: (value: Response) => void;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = String(input);
        if (url.includes("manifest.json")) return json(manifest);
        return new Promise<Response>((resolve) => {
          resolveIndex = resolve;
        });
      }),
    );
    const { scheduleSearch } = await import("../src/app/search");
    const input = document.getElementById("s") as HTMLInputElement;
    input.value = "Elrond";
    scheduleSearch(input);
    await new Promise((resolve) => setTimeout(resolve, 150));

    input.value = "Changed";
    resolveIndex(json(searchIndex));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(document.querySelector("[data-result-index]")).toBeNull();
  });

  it("labels result trees in English and falls back for unknown trees", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = String(input);
        if (url.includes("manifest.json")) return json(manifest);
        if (url.includes("search-index.json")) {
          return json([
            { ...searchIndex[0], key: "a", name: "Alpha", tree: "eldar" },
            { ...searchIndex[0], key: "b", name: "Beta", tree: "casari" },
          ]);
        }
        return { ok: false, status: 404, json: async () => null } as unknown as Response;
      }),
    );
    const { scheduleSearch } = await import("../src/app/search");
    const { state } = await import("../src/app/state");
    state.locale = "en";
    state.manifest = manifest;
    const input = document.getElementById("s") as HTMLInputElement;
    input.value = "a";
    scheduleSearch(input);
    await vi.waitFor(() => expect(document.querySelector("[data-result-index]")).not.toBeNull());
    expect(document.getElementById("s-results")?.textContent).toContain("Elves");
    expect(document.getElementById("s-results")?.textContent).toContain("casari");

    state.locale = "fa";
    scheduleSearch(input);
    await vi.waitFor(() =>
      expect(document.getElementById("s-results")?.textContent).toContain("الف‌ها"),
    );
  });

  it("clears a root that has no input, clear button or id", async () => {
    const { clearSearch } = await import("../src/app/search");
    const bare = document.createElement("div");
    expect(() => clearSearch(bare)).not.toThrow();
  });

  it("reports a failed search even without results and status elements", async () => {
    document.getElementById("s-results")?.remove();
    document.getElementById("s-status")?.remove();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = String(input);
        if (url.includes("manifest.json")) return json(manifest);
        throw new Error("offline");
      }),
    );
    const { scheduleSearch } = await import("../src/app/search");
    const input = document.getElementById("s") as HTMLInputElement;
    input.value = "Elrond";
    scheduleSearch(input);
    await vi.waitFor(() => expect(input.getAttribute("aria-expanded")).toBe("true"));
  });

  it("returns early for loose inputs, roots without an id and empty queries", async () => {
    document.body.innerHTML = `
      <input data-search-input id="loose" />
      <div data-search-root><input data-search-input id="no-id" /></div>`;
    const { onSearchKeydown, scheduleSearch } = await import("../src/app/search");
    const loose = document.getElementById("loose") as HTMLInputElement;
    const noId = document.getElementById("no-id") as HTMLInputElement;
    loose.addEventListener("keydown", onSearchKeydown);

    loose.value = "Elrond";
    scheduleSearch(loose);
    noId.value = "Elrond";
    scheduleSearch(noId);
    noId.addEventListener("keydown", onSearchKeydown);
    noId.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 150));

    const root = document.createElement("div");
    root.dataset.searchRoot = "";
    root.dataset.searchId = "s2";
    const scoped = document.createElement("input");
    scoped.setAttribute("data-search-input", "");
    root.append(scoped);
    document.body.append(root);
    scoped.addEventListener("keydown", onSearchKeydown);
    scoped.value = "Elrond";
    scheduleSearch(scoped);
    scoped.value = "";
    scoped.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  });

  it("stops an error from painting into a disconnected input", async () => {
    let rejectIndex!: (reason: Error) => void;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = String(input);
        if (url.includes("manifest.json")) return json(manifest);
        return new Promise<Response>((_, reject) => {
          rejectIndex = reject;
        });
      }),
    );
    const { scheduleSearch } = await import("../src/app/search");
    const input = document.getElementById("s") as HTMLInputElement;
    input.value = "Elrond";
    scheduleSearch(input);
    await new Promise((resolve) => setTimeout(resolve, 150));

    input.remove();
    rejectIndex(new Error("offline"));
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

  it("skips rendering when the results container disappeared", async () => {
    const { scheduleSearch } = await import("../src/app/search");
    const input = document.getElementById("s") as HTMLInputElement;
    input.value = "Elrond";
    scheduleSearch(input);
    await vi.waitFor(() => expect(document.querySelector("[data-result-index]")).not.toBeNull());

    document.getElementById("s-results")?.remove();
    scheduleSearch(input);
    await new Promise((resolve) => setTimeout(resolve, 150));
  });

  it("caps long result lists and labels Persian names", async () => {
    const many = Array.from({ length: 21 }, (_, index) => ({
      ...searchIndex[0],
      key: `k${index}`,
      name: `Name${index}`,
      nameFa: `نام${index}`,
    }));
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: string | URL | Request) => {
        const url = String(input);
        if (url.includes("manifest.json")) return json(manifest);
        if (url.includes("search-index.json")) return json(many);
        return { ok: false, status: 404, json: async () => null } as unknown as Response;
      }),
    );
    const { scheduleSearch } = await import("../src/app/search");
    const input = document.getElementById("s") as HTMLInputElement;
    input.value = "Name";
    scheduleSearch(input);
    await vi.waitFor(() =>
      expect(document.querySelectorAll("[data-result-index]")).toHaveLength(20),
    );
    expect(document.getElementById("s-results")?.textContent).toContain("نام");
  });

  it("handles tree-scoped search without loaded tree data and bare roots", async () => {
    const { closeAllSearches, scheduleSearch } = await import("../src/app/search");
    const { setRoot } = await import("../src/app/state");
    setRoot(document.body);
    document.body.insertAdjacentHTML(
      "beforeend",
      `<div data-search-root data-search-id="t" data-search-scope="tree"><input id="t" data-search-input /></div>
       <div data-search-root></div>`,
    );
    const input = document.getElementById("t") as HTMLInputElement;
    input.value = "Elrond";
    scheduleSearch(input);
    await new Promise((resolve) => setTimeout(resolve, 150));
    closeAllSearches();
  });

  it("ignores results that are no longer in a search root or have no item", async () => {
    const { chooseResult } = await import("../src/app/search");
    const { state } = await import("../src/app/state");
    document.body.insertAdjacentHTML(
      "beforeend",
      `<div data-search-root><li id="no-root-id" data-result-index="0"></li></div>`,
    );
    chooseResult(document.getElementById("no-root-id")!);

    state.searches.set("s", { items: [], active: -1 });
    const option = document.createElement("li");
    option.dataset.resultIndex = "0";
    document.querySelector("[data-search-root]")?.append(option);
    chooseResult(option);
  });

  it("ignores a search root without an id", async () => {
    document.body.innerHTML = `<div data-search-root><input data-search-input /></div>`;
    const { scheduleSearch } = await import("../src/app/search");
    const input = document.querySelector("input") as HTMLInputElement;
    input.value = "Elrond";
    expect(() => scheduleSearch(input)).not.toThrow();
    input.value = "";
    expect(() => scheduleSearch(input)).not.toThrow();
  });

  it("ignores keydowns on non-input targets and a pending search with no results", async () => {
    const { onSearchKeydown, scheduleSearch } = await import("../src/app/search");
    window.addEventListener("keydown", onSearchKeydown);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown" }));
    window.removeEventListener("keydown", onSearchKeydown);

    document
      .querySelector("[data-search-root]")!
      .dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));

    const input = document.getElementById("s") as HTMLInputElement;
    input.addEventListener("keydown", onSearchKeydown);
    input.value = "zzzzzz";
    scheduleSearch(input);
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await new Promise((resolve) => setTimeout(resolve, 150));
  });

  it("keeps active-result updates safe when the container disappears", async () => {
    const { onSearchKeydown, scheduleSearch } = await import("../src/app/search");
    const input = document.getElementById("s") as HTMLInputElement;
    input.addEventListener("keydown", onSearchKeydown);
    input.value = "Elrond";
    scheduleSearch(input);
    await vi.waitFor(() => expect(document.querySelector("[data-result-index]")).not.toBeNull());

    document.getElementById("s-results")!.remove();
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
  });

  it("handles ArrowUp with no items and Enter without an option element", async () => {
    const { onSearchKeydown, scheduleSearch } = await import("../src/app/search");
    const input = document.getElementById("s") as HTMLInputElement;
    input.addEventListener("keydown", onSearchKeydown);
    input.value = "zzzzzz";
    scheduleSearch(input);
    await vi.waitFor(() => expect(document.querySelector(".search-empty")).not.toBeNull());
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true }));
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    document.querySelector("[data-search-clear]")?.remove();
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));

    input.value = "Elrond";
    scheduleSearch(input);
    await vi.waitFor(() => expect(document.querySelector("[data-result-index]")).not.toBeNull());
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    document.getElementById("s-results")!.remove();
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  });

  it("does nothing when choosing a stale result", async () => {
    const { chooseResult } = await import("../src/app/search");
    const option = document.createElement("li");
    option.dataset.resultIndex = "0";
    expect(() => chooseResult(option)).not.toThrow();
    document.querySelector("[data-search-root]")?.append(option);
    chooseResult(option); // no search state for this id
  });
});
